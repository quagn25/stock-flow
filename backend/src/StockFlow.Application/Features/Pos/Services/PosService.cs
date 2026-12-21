using MediatR;
using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Pos.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Pos.Services;

public class PosService : IPosService
{
    private readonly IOrderRepository _orderRepository;
    private readonly ICustomerRepository _customerRepository;
    private readonly IRepository<Product, int> _productRepository;
    private readonly IRepository<DomainInventory, int> _inventoryRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMediator _mediator;

    public PosService(
        IOrderRepository orderRepository,
        ICustomerRepository customerRepository,
        IRepository<Product, int> productRepository,
        IRepository<DomainInventory, int> inventoryRepository,
        IUnitOfWork unitOfWork,
        IMediator mediator)
    {
        _orderRepository = orderRepository;
        _customerRepository = customerRepository;
        _productRepository = productRepository;
        _inventoryRepository = inventoryRepository;
        _unitOfWork = unitOfWork;
        _mediator = mediator;
    }

    public async Task<Result<PosCheckoutResponseDto>> CheckoutAsync(Guid cashierUserId, string cashierName, PosCheckoutRequest request, bool allowManualDiscount = false)
    {
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var normalizedKey = request.IdempotencyKey.Trim();
            var existingOrder = await _orderRepository.FirstOrDefaultAsync(o => o.IdempotencyKey == normalizedKey);
            if (existingOrder != null)
            {
                var detailedOrder = await _orderRepository.GetByIdWithDetailsAsync(existingOrder.Id) ?? existingOrder;
                return BuildExistingOrderResponse(detailedOrder, cashierName);
            }
        }

        if (request.PaymentMethod != PaymentMethod.Cash && request.PaymentMethod != PaymentMethod.BankTransfer)
        {
            return Error.Validation("Pos.InvalidPaymentMethod", "POS chỉ hỗ trợ thanh toán Tiền mặt hoặc Chuyển khoản QR.");
        }

        if (request.Items == null || request.Items.Count == 0)
        {
            return Error.Validation("Pos.EmptyItems", "Đơn hàng tại quầy phải có ít nhất 1 sản phẩm.");
        }

        // 1. Gộp các sản phẩm trùng lặp trong giỏ và chống overflow
        var groupedLongItems = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                Quantity = g.Sum(x => (long)x.Quantity),
                UnitPrice = g.First().UnitPrice
            })
            .ToList();

        if (groupedLongItems.Any(x => x.Quantity <= 0 || x.Quantity > int.MaxValue || x.ProductId <= 0))
        {
            return Error.Validation("Pos.InvalidItems", "Sản phẩm hoặc số lượng không hợp lệ.");
        }

        var groupedItems = groupedLongItems
            .Select(x => new { x.ProductId, Quantity = (int)x.Quantity, x.UnitPrice })
            .ToList();

        // 2. Tải và kiểm tra sản phẩm & tồn kho
        var productIds = groupedItems.Select(x => x.ProductId).ToList();
        var productList = await _productRepository.GetListAsync(p => productIds.Contains(p.Id)) ?? new List<Product>();
        var productMap = productList.ToDictionary(p => p.Id);

        var inventoryList = await _inventoryRepository.GetListAsync(i => productIds.Contains(i.ProductId)) ?? new List<DomainInventory>();
        var inventoryMap = inventoryList.ToDictionary(i => i.ProductId);

        foreach (var item in groupedItems)
        {
            if (!productMap.TryGetValue(item.ProductId, out var product))
            {
                return Error.NotFound("Pos.ProductNotFound", $"Không tìm thấy sản phẩm #{item.ProductId}.");
            }

            if (!product.IsActive)
            {
                return Error.Validation("Pos.ProductInactive", $"Sản phẩm '{product.Name}' đã ngừng kinh doanh.");
            }

            if (!inventoryMap.TryGetValue(item.ProductId, out var inventory) || inventory.AvailableQuantity < item.Quantity)
            {
                var available = inventory?.AvailableQuantity ?? 0;
                return Error.Validation("Pos.InsufficientStock", $"Sản phẩm '{product.Name}' không đủ tồn kho khả dụng (còn {available}, yêu cầu {item.Quantity}).");
            }
        }

        // 3. Xác định khách hàng (Khách tích hợp hoặc Khách lẻ tại quầy)
        Customer? customer = null;
        if (request.CustomerId.HasValue && request.CustomerId.Value > 0)
        {
            customer = await _customerRepository.GetByIdAsync(request.CustomerId.Value);
        }

        if (customer == null)
        {
            // Tìm khách hàng mặc định hoặc lấy khách hàng đầu tiên
            var defaultCustomers = await _customerRepository.GetListAsync(c => c.CustomerCode == "KH-RETAIL" || c.CustomerCode == "KH-2026-001");
            customer = defaultCustomers?.FirstOrDefault();

            if (customer == null)
            {
                return Error.Validation("Pos.RetailCustomerNotSeeded", "Không tìm thấy hồ sơ khách lẻ mặc định (KH-RETAIL) trong hệ thống.");
            }
        }

        var customerName = !string.IsNullOrWhiteSpace(request.CustomerName) ? request.CustomerName.Trim() : customer.FullName;
        var customerPhone = !string.IsNullOrWhiteSpace(request.CustomerPhone) ? request.CustomerPhone.Trim() : customer.PhoneNumber;

        // 4. Tạo Order
        var orderCode = await _orderRepository.GenerateOrderCodeAsync();
        var order = new Order(
            orderCode,
            customer.Id,
            customerName,
            customerPhone,
            "Bán trực tiếp tại quầy POS"
        );
        order.SetIdempotencyKey(request.IdempotencyKey);

        var responseItems = new List<PosCheckoutItemDto>();

        foreach (var item in groupedItems)
        {
            var product = productMap[item.ProductId];
            // Luôn lấy giá bán niêm yết từ DB, không tin UnitPrice do client gửi lên
            var unitPrice = product.SellingPrice;
            order.AddItem(product.Id, item.Quantity, unitPrice, product.CostPrice);

            responseItems.Add(new PosCheckoutItemDto
            {
                ProductId = product.Id,
                ProductName = product.Name,
                Sku = product.SKU,
                Unit = product.Unit ?? string.Empty,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
                LineTotal = unitPrice * item.Quantity
            });
        }

        var subTotal = order.OrderItems.Sum(x => x.SubTotal);
        if (!allowManualDiscount && request.DiscountAmount > 0)
        {
            return Error.Forbidden("Pos.DiscountNotAllowed", "Chỉ quản trị viên (Admin) mới được áp dụng chiết khấu thủ công tại quầy.");
        }
        if (request.DiscountAmount < 0 || request.DiscountAmount > subTotal)
        {
            return Error.Validation("Pos.InvalidDiscount", "Số tiền giảm giá không hợp lệ.");
        }

        order.CalculateTotal(shippingFee: 0, discountAmount: request.DiscountAmount);

        // 5. Kiểm tra tiền khách trả & tiền thối
        var totalAmount = order.TotalAmount;
        var paidAmount = request.CustomerPaidAmount;

        if (request.PaymentMethod == PaymentMethod.Cash)
        {
            if (paidAmount < totalAmount)
            {
                return Error.Validation("Pos.InsufficientPaidAmount", $"Số tiền khách đưa ({paidAmount:N0} đ) không đủ để thanh toán ({totalAmount:N0} đ).");
            }
        }
        else // Chuyển khoản QR tại quầy
        {
            if (paidAmount > 0 && paidAmount < totalAmount)
            {
                return Error.Validation("Pos.InsufficientPaidAmount", $"Số tiền chuyển khoản ({paidAmount:N0} đ) không đủ để thanh toán ({totalAmount:N0} đ).");
            }
            if (paidAmount <= 0)
            {
                paidAmount = totalAmount;
            }
        }

        var changeAmount = paidAmount >= totalAmount ? paidAmount - totalAmount : 0;

        // 6. Hoàn tất đơn hàng POS
        order.Confirm();
        order.CompletePosOrder();

        // 7. Tạo bản ghi thanh toán (bỏ qua Payment(0) khi đơn giảm 100%)
        string txCode;
        string paymentStatusText;
        if (totalAmount > 0)
        {
            var payment = new Payment(0, request.PaymentMethod, totalAmount);
            txCode = request.PaymentMethod == PaymentMethod.Cash
                ? $"CASH-{order.OrderCode}"
                : (!string.IsNullOrWhiteSpace(request.TransactionCode) ? request.TransactionCode : $"QR-{order.OrderCode}");

            payment.MarkAsPaid(txCode, DateTime.UtcNow);

            var paymentEvent = new PaymentEvent(
                paymentId: 0,
                eventType: PaymentEventType.Paid,
                previousStatus: PaymentStatus.Pending,
                newStatus: PaymentStatus.Paid,
                amount: totalAmount,
                provider: request.PaymentMethod.ToString(),
                referenceCode: txCode,
                performedByUserId: cashierUserId,
                occurredAt: DateTime.UtcNow
            );
            payment.Events.Add(paymentEvent);
            order.SetPayment(payment);
            paymentStatusText = payment.Status.ToString();
        }
        else
        {
            txCode = $"FREE-{order.OrderCode}";
            paymentStatusText = PaymentStatus.Paid.ToString();
        }

        // 8. Lưu vào DB và kích hoạt trừ kho trong cùng một transaction để tránh đơn hàng "ma"
        try
        {
            await _unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                await _orderRepository.AddAsync(order, ct);
                await _unitOfWork.SaveChangesAsync(ct);

                await _mediator.Publish(new OrderConfirmedEvent(order, cashierUserId, isFromReservation: false), ct);
                await _unitOfWork.SaveChangesAsync(ct);
                return true;
            });
        }
        catch (BusinessRuleException ex)
        {
            return Error.Validation("Pos.BusinessRule", ex.Message);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Error.Conflict("Inventory.ConcurrencyConflict", "Dữ liệu tồn kho đã bị thay đổi bởi giao dịch khác. Vui lòng thử lại.");
        }

        var responseDto = new PosCheckoutResponseDto
        {
            OrderId = order.Id,
            OrderCode = order.OrderCode,
            CreatedAt = order.CreatedAt,
            CashierName = !string.IsNullOrWhiteSpace(cashierName) ? cashierName : "Thu ngân",
            CustomerName = customerName,
            CustomerPhone = customerPhone,
            SubTotal = order.SubTotal,
            DiscountAmount = order.DiscountAmount,
            TotalAmount = totalAmount,
            CustomerPaidAmount = paidAmount,
            ChangeAmount = changeAmount,
            PaymentMethod = request.PaymentMethod.ToString(),
            PaymentStatus = paymentStatusText,
            TransactionCode = txCode,
            Note = request.Note,
            Items = responseItems
        };

        return responseDto;
    }

    private static PosCheckoutResponseDto BuildExistingOrderResponse(Order order, string cashierName)
    {
        return new PosCheckoutResponseDto
        {
            OrderId = order.Id,
            OrderCode = order.OrderCode,
            CreatedAt = order.CreatedAt,
            CashierName = !string.IsNullOrWhiteSpace(cashierName) ? cashierName : "Thu ngân",
            CustomerName = order.RecipientName,
            CustomerPhone = order.RecipientPhone,
            SubTotal = order.SubTotal,
            DiscountAmount = order.DiscountAmount,
            TotalAmount = order.TotalAmount,
            CustomerPaidAmount = order.TotalAmount,
            ChangeAmount = 0,
            PaymentMethod = order.Payment?.Method.ToString() ?? PaymentMethod.Cash.ToString(),
            PaymentStatus = order.Payment?.Status.ToString() ?? PaymentStatus.Paid.ToString(),
            TransactionCode = order.Payment?.TransactionCode ?? string.Empty,
            Items = order.OrderItems.Select(i => new PosCheckoutItemDto
            {
                ProductId = i.ProductId,
                ProductName = i.Product?.Name ?? string.Empty,
                Sku = i.Product?.SKU ?? string.Empty,
                Unit = i.Product?.Unit ?? string.Empty,
                Quantity = i.Quantity,
                UnitPrice = i.UnitPrice,
                LineTotal = i.SubTotal
            }).ToList()
        };
    }
}
