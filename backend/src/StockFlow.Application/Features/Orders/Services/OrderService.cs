using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orderRepository;
        private readonly ICustomerRepository _customerRepository;
        private readonly IProductRepository _productRepository;
        private readonly IUnitOfWork _unitOfWork;

        public OrderService(
            IOrderRepository orderRepository,
            ICustomerRepository customerRepository,
            IProductRepository productRepository,
            IUnitOfWork unitOfWork)
        {
            _orderRepository = orderRepository;
            _customerRepository = customerRepository;
            _productRepository = productRepository;
            _unitOfWork = unitOfWork;
        }

        public async Task<Result<OrderDto>> CreateOrderAsync(Guid userId, CreateOrderRequest request)
        {
            var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
            if (customer == null)
                return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

            var address = customer.CustomerAddresses.FirstOrDefault(a => a.Id == request.CustomerAddressId);
            if (address == null)
                return Error.NotFound("Address.NotFound", "Không tìm thấy địa chỉ giao hàng.");

            if (request.Items == null || !request.Items.Any())
                return Error.Validation("Order.NoItems", "Đơn hàng phải có ít nhất 1 sản phẩm.");

            string fullAddress = $"{address.AddressLine}, {address.Ward}, {address.District}, {address.Province}";
            string orderCode = await _orderRepository.GenerateOrderCodeAsync();

            var order = new Order(
                orderCode,
                customer.Id,
                address.RecipientName,
                address.Phone,
                fullAddress
            );

            // Xử lý từng Item
            foreach (var itemReq in request.Items)
            {
                var product = await _productRepository.GetByIdAsync(itemReq.ProductId);
                if (product == null)
                    return Error.NotFound("Product.NotFound", $"Sản phẩm {itemReq.ProductId} không tồn tại.");
                
                if (!product.IsActive)
                    return Error.Validation("Product.Inactive", $"Sản phẩm {product.Name} đã ngừng bán.");

                // Tạm thời bỏ qua validate tồn kho vì logic Inventory chưa ghép nối toàn bộ. 
                // Có thể bổ sung check IInventoryService.GetStockAvailableAsync() ở đây.
                
                order.AddItem(product.Id, itemReq.Quantity, product.SellingPrice);
            }

            order.CalculateTotal(); // 0 phí ship, 0 giảm giá tạm thời

            // Khởi tạo Payment
            var payment = new Payment(0, request.PaymentMethod, order.TotalAmount);
            // Entity Framework Core yêu cầu gán reference đúng
            // order.Payment = payment; // private set. Phải tạo OrderId?
            // Hoặc Payment tạo ra sau. Tạm thời mình xử lý theo repository pattern:
            
            await _orderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync(); // Sau bước này Order có Id

            // Lưu payment
            var paymentToAdd = new Payment(order.Id, request.PaymentMethod, order.TotalAmount);
            // Tuy nhiên cần add Payment vào DbContext... Vì EF Core sẽ cần IRepository<Payment>
            // Tạm thời bỏ qua bước lưu bảng Payment riêng nếu ta map cấu hình HasOne. 
            // Nếu Domain thiết kế Payment phụ thuộc Order, có thể gọi trực tiếp DbContext hoặc tách logic.
            // Để đơn giản, ta sẽ chỉ khởi tạo Order lúc này.

            return MapToDto(order, customer);
        }

        public async Task<Result<PagedList<OrderDto>>> GetMyOrdersAsync(Guid userId, OrderListQuery query)
        {
            var customer = await _customerRepository.GetByUserIdAsync(userId);
            if (customer == null)
                return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ.");

            query.CustomerId = customer.Id;
            var pagedOrders = await _orderRepository.GetPagedOrdersAsync(query);
            
            var dtos = pagedOrders.Items.Select(o => MapToDto(o, o.Customer)).ToList();
            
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

            return MapToDto(order, order.Customer);
        }

        public async Task<Result<PagedList<OrderDto>>> GetAllOrdersAsync(OrderListQuery query)
        {
            var pagedOrders = await _orderRepository.GetPagedOrdersAsync(query);
            
            var dtos = pagedOrders.Items.Select(o => MapToDto(o, o.Customer)).ToList();
            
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

            return MapToDto(order, order.Customer);
        }

        public async Task<Result> UpdateOrderStatusAsync(long id, OrderStatus newStatus)
        {
            var order = await _orderRepository.GetByIdWithDetailsAsync(id);
            if (order == null)
                return Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng.");

            try
            {
                switch (newStatus)
                {
                    case OrderStatus.Confirmed:
                        order.Confirm();
                        break;
                    case OrderStatus.Processing:
                        order.StartProcessing();
                        break;
                    case OrderStatus.Shipped:
                        order.Ship();
                        break;
                    case OrderStatus.Completed:
                        order.Complete();
                        break;
                    case OrderStatus.Cancelled:
                        order.Cancel();
                        break;
                    default:
                        return Error.Validation("Order.InvalidStatus", "Trạng thái không hợp lệ.");
                }

                _orderRepository.Update(order);
                await _unitOfWork.SaveChangesAsync();
                
                return Result.Success();
            }
            catch (InvalidOperationException ex)
            {
                return Error.Validation("Order.InvalidTransition", ex.Message);
            }
        }

        private OrderDto MapToDto(Order order, Customer customer)
        {
            return new OrderDto
            {
                Id = order.Id,
                OrderCode = order.OrderCode,
                CustomerId = order.CustomerId,
                CustomerName = customer?.FullName ?? "",
                Status = order.Status,
                SubTotal = order.SubTotal,
                ShippingFee = order.ShippingFee,
                DiscountAmount = order.DiscountAmount,
                TotalAmount = order.TotalAmount,
                RecipientName = order.RecipientName,
                RecipientPhone = order.RecipientPhone,
                ShippingAddress = order.ShippingAddress,
                CreatedAt = order.CreatedAt,
                Items = order.OrderItems.Select(i => new OrderItemDto
                {
                    Id = i.Id,
                    ProductId = i.ProductId,
                    ProductName = i.Product?.Name ?? "",
                    ProductSku = i.Product?.SKU ?? "",
                    Quantity = i.Quantity,
                    UnitPrice = i.UnitPrice,
                    SubTotal = i.SubTotal
                }).ToList()
            };
        }
    }
}
