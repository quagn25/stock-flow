namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryDto
{
    public int ProductId { get; set; }
    public string ProductSKU { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public int ReservedQuantity { get; set; }
    public int AvailableQuantity => Math.Max(0, Quantity - ReservedQuantity);
    public int MinimumStock { get; set; }
    public int MaximumStock { get; set; }
    public int SuggestedOrderQuantity => MaximumStock > 0 ? Math.Max(0, MaximumStock - AvailableQuantity) : 0;
    public bool IsLowStock => AvailableQuantity <= MinimumStock;
}
