namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class UpdatePurchaseOrderDraftRequest
{
    public DateTime? ExpectedDeliveryDate { get; set; }

    public List<PurchaseOrderItemRequest> Items { get; set; } = new();
}
