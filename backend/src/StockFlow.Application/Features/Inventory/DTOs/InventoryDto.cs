namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryDto
{
    public int ProductId { get; set; }
    public string ProductSKU { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public int MinimumStock { get; set; }
    public bool IsLowStock => Quantity <= MinimumStock;
}
