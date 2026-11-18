using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Events;

public class OrderConfirmedEvent : INotification
{
    public Order Order { get; }
    public Guid CurrentUserId { get; }

    public OrderConfirmedEvent(Order order, Guid currentUserId)
    {
        Order = order;
        CurrentUserId = currentUserId;
    }
}
