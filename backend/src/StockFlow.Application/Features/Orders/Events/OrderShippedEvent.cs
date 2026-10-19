using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Events;

public class OrderShippedEvent : INotification
{
    public Order Order { get; }
    public Guid CurrentUserId { get; }

    public OrderShippedEvent(Order order, Guid currentUserId)
    {
        Order = order;
        CurrentUserId = currentUserId;
    }
}
