namespace StockFlow.Application.Features.Inventory.DTOs;

public class UpdateMinimumStockRequest
{
    public int ProductId { get; set; }
    public int MinimumStock { get; set; } // Phải >= 0
}
