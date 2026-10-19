using MediatR;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class PaymentFailedNotificationHandler : INotificationHandler<PaymentFailedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly IOrderRepository _orderRepository;
    private readonly ICustomerRepository _customerRepository;

    public PaymentFailedNotificationHandler(
        INotificationService notificationService,
        IOrderRepository orderRepository,
        ICustomerRepository customerRepository)
    {
        _notificationService = notificationService;
        _orderRepository = orderRepository;
        _customerRepository = customerRepository;
    }

    public async Task Handle(PaymentFailedEvent notification, CancellationToken ct)
    {
        var order = await _orderRepository.GetByIdAsync(notification.OrderId, ct);
        if (order == null) return;

        var customer = await _customerRepository.GetByIdAsync(order.CustomerId, ct);
        if (customer?.UserId == null || customer.UserId == Guid.Empty)
            return;

        await _notificationService.CreateAsync(
            recipientUserId: customer.UserId,
            type: NotificationType.PaymentFailed,
            title: "Thanh toán thất bại",
            message: $"Thanh toán cho đơn hàng #{order.OrderCode} thất bại. Lý do: {notification.Reason}.",
            resourceUrl: $"/orders/{order.Id}",
            relatedEntityId: order.Id,
            ct: ct);
    }
}
