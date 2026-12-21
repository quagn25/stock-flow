using MediatR;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class OrderConfirmedNotificationHandler : INotificationHandler<OrderConfirmedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly ICustomerRepository _customerRepository;

    public OrderConfirmedNotificationHandler(
        INotificationService notificationService,
        ICustomerRepository customerRepository)
    {
        _notificationService = notificationService;
        _customerRepository = customerRepository;
    }

    public async Task Handle(OrderConfirmedEvent notification, CancellationToken ct)
    {
        var order = notification.Order;
        var customer = await _customerRepository.GetByIdAsync(order.CustomerId, ct);
        if (customer?.UserId == null || customer.UserId == Guid.Empty)
            return;

        await _notificationService.CreateAsync(
            recipientUserId: customer.UserId,
            type: NotificationType.OrderConfirmed,
            title: "Đơn hàng đã được xác nhận",
            message: $"Đơn hàng #{order.OrderCode} của bạn đã được xác nhận và đang được xử lý.",
            resourceUrl: $"/orders/{order.Id}",
            relatedEntityId: order.Id,
            ct: ct,
            saveChanges: false);
    }
}
