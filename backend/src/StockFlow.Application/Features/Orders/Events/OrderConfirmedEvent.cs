using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Events;

public class OrderConfirmedEvent : INotification
{
    public Order Order { get; }
    public Guid CurrentUserId { get; }
    public bool IsFromReservation { get; }

    public OrderConfirmedEvent(Order order, Guid currentUserId, bool isFromReservation = true)
    {
        Order = order;
        CurrentUserId = currentUserId;
        IsFromReservation = isFromReservation;
    }
}
