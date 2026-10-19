using MediatR;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.PurchaseOrders.Events;

public class POReceivedEvent : INotification
{
    public PurchaseOrder PurchaseOrder { get; }
    public Guid ReceivedByUserId { get; }

    public POReceivedEvent(PurchaseOrder purchaseOrder, Guid receivedByUserId)
    {
        PurchaseOrder = purchaseOrder;
        ReceivedByUserId = receivedByUserId;
    }
}
