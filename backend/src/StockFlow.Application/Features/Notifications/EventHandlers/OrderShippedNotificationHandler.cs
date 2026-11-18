using MediatR;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class OrderShippedNotificationHandler : INotificationHandler<OrderShippedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly ICustomerRepository _customerRepository;

    public OrderShippedNotificationHandler(
        INotificationService notificationService,
        ICustomerRepository customerRepository)
    {
        _notificationService = notificationService;
        _customerRepository = customerRepository;
    }

    public async Task Handle(OrderShippedEvent notification, CancellationToken ct)
    {
        var order = notification.Order;
        var customer = await _customerRepository.GetByIdAsync(order.CustomerId, ct);
        if (customer?.UserId == null || customer.UserId == Guid.Empty)
            return;

        await _notificationService.CreateAsync(
            recipientUserId: customer.UserId,
            type: NotificationType.OrderShipped,
            title: "Đơn hàng đang trên đường giao",
            message: $"Đơn hàng #{order.OrderCode} của bạn đang trên đường giao tới bạn.",
            resourceUrl: $"/orders/{order.Id}",
            relatedEntityId: order.Id,
            ct: ct);
    }
}
