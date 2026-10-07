namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class PurchaseOrderItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }
}
