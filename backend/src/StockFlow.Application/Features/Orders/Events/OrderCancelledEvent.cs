using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Events;

public class OrderCancelledEvent : INotification
{
    public Order Order { get; }
    public Guid CurrentUserId { get; }

    public OrderCancelledEvent(Order order, Guid currentUserId)
    {
        Order = order;
        CurrentUserId = currentUserId;
    }
}
