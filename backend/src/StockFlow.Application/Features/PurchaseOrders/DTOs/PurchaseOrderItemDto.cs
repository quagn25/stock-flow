namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class PurchaseOrderItemDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public decimal SubTotal { get; set; }
}
