using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Events;

public class OrderCompletedEvent : INotification
{
    public Order Order { get; }
    public Guid CurrentUserId { get; }

    public OrderCompletedEvent(Order order, Guid currentUserId)
    {
        Order = order;
        CurrentUserId = currentUserId;
    }
}
