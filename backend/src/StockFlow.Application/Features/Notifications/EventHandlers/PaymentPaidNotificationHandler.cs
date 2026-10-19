using MediatR;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class PaymentPaidNotificationHandler : INotificationHandler<PaymentCompletedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly IOrderRepository _orderRepository;
    private readonly ICustomerRepository _customerRepository;

    public PaymentPaidNotificationHandler(
        INotificationService notificationService,
        IOrderRepository orderRepository,
        ICustomerRepository customerRepository)
    {
        _notificationService = notificationService;
        _orderRepository = orderRepository;
        _customerRepository = customerRepository;
    }

    public async Task Handle(PaymentCompletedEvent notification, CancellationToken ct)
    {
        var order = await _orderRepository.GetByIdAsync(notification.OrderId, ct);
        if (order == null) return;

        var customer = await _customerRepository.GetByIdAsync(order.CustomerId, ct);
        if (customer?.UserId == null || customer.UserId == Guid.Empty)
            return;

        await _notificationService.CreateAsync(
            recipientUserId: customer.UserId,
            type: NotificationType.PaymentPaid,
            title: "Thanh toán thành công",
            message: $"Thanh toán cho đơn hàng #{order.OrderCode} thành công với số tiền {notification.Amount:N0} đ.",
            resourceUrl: $"/orders/{order.Id}",
            relatedEntityId: order.Id,
            ct: ct);
    }
}
