using MediatR;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class OrderCompletedNotificationHandler : INotificationHandler<OrderCompletedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly ICustomerRepository _customerRepository;

    public OrderCompletedNotificationHandler(
        INotificationService notificationService,
        ICustomerRepository customerRepository)
    {
        _notificationService = notificationService;
        _customerRepository = customerRepository;
    }

    public async Task Handle(OrderCompletedEvent notification, CancellationToken ct)
    {
        var order = notification.Order;
        var customer = await _customerRepository.GetByIdAsync(order.CustomerId, ct);
        if (customer?.UserId == null || customer.UserId == Guid.Empty)
            return;

        await _notificationService.CreateAsync(
            recipientUserId: customer.UserId,
            type: NotificationType.OrderCompleted,
            title: "Đơn hàng đã hoàn tất",
            message: $"Đơn hàng #{order.OrderCode} đã giao thành công. Cảm ơn bạn đã mua sắm tại StockFlow!",
            resourceUrl: $"/orders/{order.Id}",
            relatedEntityId: order.Id,
            ct: ct);
    }
}
