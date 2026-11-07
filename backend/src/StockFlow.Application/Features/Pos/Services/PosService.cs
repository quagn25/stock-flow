using MediatR;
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

    public async Task<Result<PosCheckoutResponseDto>> CheckoutAsync(Guid cashierUserId, string cashierName, PosCheckoutRequest request)
    {
        if (request.Items == null || request.Items.Count == 0)
        {
            return Error.Validation("Pos.EmptyItems", "Đơn hàng tại quầy phải có ít nhất 1 sản phẩm.");
        }

        // 1. Gộp các sản phẩm trùng lặp trong giỏ
        var groupedItems = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                Quantity = g.Sum(x => x.Quantity),
                UnitPrice = g.First().UnitPrice
            })
            .ToList();

        if (groupedItems.Any(x => x.Quantity <= 0 || x.ProductId <= 0))
        {
            return Error.Validation("Pos.InvalidItems", "Sản phẩm hoặc số lượng không hợp lệ.");
        }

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

            if (!inventoryMap.TryGetValue(item.ProductId, out var inventory) || inventory.Quantity < item.Quantity)
            {
                var available = inventory?.Quantity ?? 0;
                return Error.Validation("Pos.InsufficientStock", $"Sản phẩm '{product.Name}' không đủ tồn kho (còn {available}, yêu cầu {item.Quantity}).");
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
                var allCustomers = await _customerRepository.GetListAsync(c => true);
                customer = allCustomers?.FirstOrDefault();
            }

            if (customer == null)
            {
                return Error.Validation("Pos.CustomerNotFound", "Không tìm thấy hồ sơ khách hàng hợp lệ để tạo đơn.");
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

        var responseItems = new List<PosCheckoutItemDto>();

        foreach (var item in groupedItems)
        {
            var product = productMap[item.ProductId];
            var unitPrice = item.UnitPrice.HasValue && item.UnitPrice.Value >= 0 ? item.UnitPrice.Value : product.SellingPrice;
            order.AddItem(product.Id, item.Quantity, unitPrice);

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
        else // Chuyển khoản QR hoặc phương thức khác
        {
            if (paidAmount <= 0)
            {
                paidAmount = totalAmount;
            }
        }

        var changeAmount = paidAmount >= totalAmount ? paidAmount - totalAmount : 0;

        // 6. Hoàn tất đơn hàng POS
        order.Confirm();
        order.CompletePosOrder();

        // 7. Tạo bản ghi thanh toán
        var payment = new Payment(0, request.PaymentMethod, totalAmount);
        var txCode = request.PaymentMethod == PaymentMethod.Cash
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

        // 8. Lưu vào DB và kích hoạt trừ kho qua Domain Event
        try
        {
            await _orderRepository.AddAsync(order);
            await _unitOfWork.SaveChangesAsync();

            await _mediator.Publish(new OrderConfirmedEvent(order, cashierUserId));
            await _unitOfWork.SaveChangesAsync();
        }
        catch (BusinessRuleException ex)
        {
            return Error.Validation("Pos.BusinessRule", ex.Message);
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
            PaymentStatus = payment.Status.ToString(),
            TransactionCode = txCode,
            Note = request.Note,
            Items = responseItems
        };

        return responseDto;
    }
}
