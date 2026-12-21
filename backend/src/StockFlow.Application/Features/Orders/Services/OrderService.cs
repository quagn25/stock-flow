using AutoMapper;
using FluentValidation;
using MediatR;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Orders.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orderRepository;
        private readonly ICustomerRepository _customerRepository;
        private readonly IProductRepository _productRepository;
        private readonly IRepository<DomainInventory, int> _inventoryRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IMediator _mediator;
        private readonly IValidator<CreateOrderRequest> _createOrderValidator;
        private readonly IRepository<Coupon, int>? _couponRepository;

        public OrderService(
            IOrderRepository orderRepository,
            ICustomerRepository customerRepository,
            IProductRepository productRepository,
            IRepository<DomainInventory, int> inventoryRepository,
            IUnitOfWork unitOfWork,
            IMapper mapper,
            IMediator mediator,
            IValidator<CreateOrderRequest> createOrderValidator,
            IRepository<Coupon, int>? couponRepository = null)
        {
            _orderRepository = orderRepository;
            _customerRepository = customerRepository;
            _productRepository = productRepository;
            _inventoryRepository = inventoryRepository;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _mediator = mediator;
            _createOrderValidator = createOrderValidator;
            _couponRepository = couponRepository;
        }

        public async Task<Result<OrderDto>> CreateOrderAsync(Guid userId, CreateOrderRequest request)
        {
            var validationResult = await _createOrderValidator.ValidateAsync(request);
            if (!validationResult.IsValid)
                return Error.Validation("Order.ValidationFailed", validationResult.Errors.First().ErrorMessage);

            var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
            if (customer == null)
                return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

            var address = customer.CustomerAddresses.FirstOrDefault(a => a.Id == request.CustomerAddressId);
            if (address == null)
                return Error.NotFound("Address.NotFound", "Không tìm thấy địa chỉ giao hàng.");

            string fullAddress = $"{address.AddressLine}, {address.Ward}, {address.District}, {address.Province}";
            string orderCode = await _orderRepository.GenerateOrderCodeAsync();

            var order = new Order(
                orderCode,
                customer.Id,
                address.RecipientName,
                address.Phone,
                fullAddress
            );

            if (!string.IsNullOrWhiteSpace(request.Note))
            {
                order.UpdateShippingDetails(null, null, null, request.Note.Trim());
            }

            // Gộp các item trùng ProductId và chống overflow số lượng
            var groupedLongItems = request.Items
                .GroupBy(i => i.ProductId)
                .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => (long)i.Quantity) })
                .ToList();

            if (groupedLongItems.Any(x => x.Quantity <= 0 || x.Quantity > int.MaxValue))
                return Error.Validation("Order.InvalidQuantity", "Số lượng sản phẩm không hợp lệ.");

            var groupedRequestItems = groupedLongItems
                .Select(x => new { x.ProductId, Quantity = (int)x.Quantity })
                .ToList();

            var productIds = groupedRequestItems.Select(x => x.ProductId).ToList();
            var inventories = await _inventoryRepository.GetListAsync(i => productIds.Contains(i.ProductId));
            var inventoryMap = inventories.ToDictionary(i => i.ProductId);

            foreach (var itemReq in groupedRequestItems)
            {
                var product = await _productRepository.GetByIdAsync(itemReq.ProductId);
                if (product == null)
                    return Error.NotFound("Product.NotFound", $"Sản phẩm {itemReq.ProductId} không tồn tại.");
                
                if (!product.IsActive)
                    return Error.Validation("Product.Inactive", $"Sản phẩm {product.Name} đã ngừng bán.");

                if (!inventoryMap.TryGetValue(itemReq.ProductId, out var inventory) || inventory.AvailableQuantity < itemReq.Quantity)
                    return Error.Validation("Inventory.InsufficientStock", $"Sản phẩm {product.Name} không đủ số lượng khả dụng trong kho.");

                inventory.ReserveStock(itemReq.Quantity);
                order.AddItem(product.Id, itemReq.Quantity, product.SellingPrice, product.CostPrice);
            }

            decimal discountAmount = 0;
            string? appliedCouponCode = null;

            if (!string.IsNullOrWhiteSpace(request.CouponCode))
            {
                if (_couponRepository == null)
                    return Error.Validation("Coupon.Unavailable", "Hệ thống mã giảm giá tạm thời không khả dụng.");

                var cleanCode = request.CouponCode.Trim().ToUpperInvariant();
                var coupon = await _couponRepository.FirstOrDefaultAsync(c => c.Code == cleanCode);
                if (coupon == null)
                    return Error.NotFound("Coupon.NotFound", "Mã giảm giá không tồn tại hoặc đã bị xóa.");

                decimal currentSubtotal = order.OrderItems.Sum(x => x.SubTotal);
                if (!coupon.IsValid(currentSubtotal, out var err))
                    return Error.Validation("Coupon.Invalid", err ?? "Mã giảm giá không hợp lệ.");

                discountAmount = coupon.CalculateDiscount(currentSubtotal);
                appliedCouponCode = coupon.Code;
                coupon.IncrementUsage();
                _couponRepository.Update(coupon);
            }

            order.CalculateTotal(shippingFee: 0, discountAmount: discountAmount, couponCode: appliedCouponCode);

            if (order.TotalAmount > 0)
            {
                var paymentToAdd = new Payment(0, request.PaymentMethod, order.TotalAmount);
                var initialPaymentEvent = new PaymentEvent(
                    paymentId: 0,
                    eventType: PaymentEventType.Created,
                    previousStatus: null,
                    newStatus: PaymentStatus.Pending,
                    amount: order.TotalAmount,
                    provider: request.PaymentMethod.ToString(),
                    referenceCode: order.OrderCode,
                    performedByUserId: userId,
                    occurredAt: DateTime.UtcNow
                );
                paymentToAdd.Events.Add(initialPaymentEvent);
                order.SetPayment(paymentToAdd);
            }

            await _orderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync(); // Lưu 1 lần duy nhất

            order = await _orderRepository.GetByIdWithDetailsAsync(order.Id);
            var dto = _mapper.Map<OrderDto>(order);
            dto.CustomerName = customer.FullName; // Mapping bổ sung nếu cần
            return dto;
        }

        public async Task<Result<PagedList<OrderDto>>> GetMyOrdersAsync(Guid userId, OrderListQuery query)
        {
            var customer = await _customerRepository.GetByUserIdAsync(userId);
            if (customer == null)
                return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ.");

            query.CustomerId = customer.Id;
            var pagedOrders = await _orderRepository.GetPagedOrdersAsync(query);
            
            var dtos = _mapper.Map<List<OrderDto>>(pagedOrders.Items);
            
            return new PagedList<OrderDto>(
                dtos,
                pagedOrders.Page,
                pagedOrders.PageSize,
                pagedOrders.TotalCount
            );
        }

        public async Task<Result<OrderDto>> GetMyOrderByIdAsync(Guid userId, long id)
        {
            var customer = await _customerRepository.GetByUserIdAsync(userId);
            if (customer == null) return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ.");

            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null || order.CustomerId != customer.Id)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            return _mapper.Map<OrderDto>(order);
        }

        public async Task<Result<OrderDto>> CancelMyOrderAsync(Guid userId, long id)
        {
            var customer = await _customerRepository.GetByUserIdAsync(userId);
            if (customer == null) return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ.");

            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null || order.CustomerId != customer.Id)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            if (order.Status != OrderStatus.Pending)
                return Error.Validation("Order.CannotCancel", "Chỉ có thể tự hủy đơn khi đang ở trạng thái Chờ xác nhận.");

            return await _unitOfWork.ExecuteInTransactionAsync<Result<OrderDto>>(async ct =>
            {
                order.Cancel();

                if (!string.IsNullOrWhiteSpace(order.CouponCode) && _couponRepository != null)
                {
                    var coupon = await _couponRepository.FirstOrDefaultAsync(c => c.Code == order.CouponCode, ct);
                    if (coupon != null)
                    {
                        coupon.DecrementUsage();
                        _couponRepository.Update(coupon);
                    }
                }

                await _mediator.Publish(new OrderCancelledEvent(order, userId), ct);
                _orderRepository.Update(order);
                await _unitOfWork.SaveChangesAsync(ct);

                return _mapper.Map<OrderDto>(order);
            });
        }

        public async Task<Result<PagedList<OrderDto>>> GetAllOrdersAsync(OrderListQuery query)
        {
            var pagedOrders = await _orderRepository.GetPagedOrdersAsync(query);
            
            var dtos = _mapper.Map<List<OrderDto>>(pagedOrders.Items);
            
            return new PagedList<OrderDto>(
                dtos,
                pagedOrders.Page,
                pagedOrders.PageSize,
                pagedOrders.TotalCount
            );
        }

        public async Task<Result<OrderDto>> GetOrderByIdAsync(long id)
        {
            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            return _mapper.Map<OrderDto>(order);
        }

        public async Task<Result<OrderDto>> UpdateOrderStatusAsync(long id, OrderStatus newStatus, Guid currentUserId)
        {
            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            try
            {
                return await _unitOfWork.ExecuteInTransactionAsync<Result<OrderDto>>(async ct =>
                {
                    var currentStatus = order.Status;

                    switch (newStatus)
                    {
                        case OrderStatus.Confirmed:
                            order.Confirm();
                            await _mediator.Publish(new OrderConfirmedEvent(order, currentUserId), ct);
                            break;
                        case OrderStatus.Processing:
                            order.StartProcessing();
                            break;
                        case OrderStatus.Shipped:
                            order.Ship();
                            await _mediator.Publish(new OrderShippedEvent(order, currentUserId), ct);
                            break;
                        case OrderStatus.Completed:
                            order.Complete();
                            await _mediator.Publish(new OrderCompletedEvent(order, currentUserId), ct);
                            break;
                        case OrderStatus.Cancelled:
                            order.Cancel();
                            if (!string.IsNullOrWhiteSpace(order.CouponCode) && _couponRepository != null)
                            {
                                var coupon = await _couponRepository.FirstOrDefaultAsync(c => c.Code == order.CouponCode, ct);
                                if (coupon != null)
                                {
                                    coupon.DecrementUsage();
                                    _couponRepository.Update(coupon);
                                }
                            }
                            if (currentStatus == OrderStatus.Pending || currentStatus == OrderStatus.Confirmed || currentStatus == OrderStatus.Processing || currentStatus == OrderStatus.Shipped)
                            {
                                await _mediator.Publish(new OrderCancelledEvent(order, currentUserId), ct);
                            }
                            break;
                        default:
                            return Error.Validation("Order.InvalidStatus", "Trạng thái không hợp lệ.");
                    }

                    _orderRepository.Update(order);
                    await _unitOfWork.SaveChangesAsync(ct);

                    return _mapper.Map<OrderDto>(order);
                });
            }
            catch (InvalidOperationException ex)
            {
                return Error.Validation("Order.InvalidTransition", ex.Message);
            }
            catch (StockFlow.Domain.Exceptions.BusinessRuleException ex)
            {
                return Error.Validation("BusinessRule", ex.Message);
            }
            catch (Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException)
            {
                return Error.Conflict("Inventory.ConcurrencyConflict", "Dữ liệu tồn kho đã bị thay đổi bởi giao dịch khác. Vui lòng thử lại.");
            }
        }

        public async Task<Result<OrderDto>> UpdateShippingDetailsAsync(long id, UpdateShippingDetailsRequest request, Guid currentUserId)
        {
            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            order.UpdateShippingDetails(
                request.CarrierName,
                request.TrackingCode,
                request.EstimatedDeliveryDate,
                request.ShippingNotes
            );

            _orderRepository.Update(order);
            await _unitOfWork.SaveChangesAsync();

            return _mapper.Map<OrderDto>(order);
        }
    }
}
