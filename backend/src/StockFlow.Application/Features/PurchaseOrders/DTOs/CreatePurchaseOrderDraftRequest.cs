namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class CreatePurchaseOrderDraftRequest
{
    public int SupplierId { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }

    public List<PurchaseOrderItemRequest> Items { get; set; } = new();
}
