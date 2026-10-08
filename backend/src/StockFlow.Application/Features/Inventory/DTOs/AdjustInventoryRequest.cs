namespace StockFlow.Application.Features.Inventory.DTOs;

public class AdjustInventoryRequest
{
    public int ProductId { get; set; }
    public int QuantityChange { get; set; } // Dương để tăng, âm để giảm
    public string Note { get; set; } = string.Empty; // Bắt buộc
}
