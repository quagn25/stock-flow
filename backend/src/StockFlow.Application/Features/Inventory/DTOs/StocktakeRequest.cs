namespace StockFlow.Application.Features.Inventory.DTOs;

public class StocktakeRequest
{
    public int ProductId { get; set; }
    public int CountedQuantity { get; set; } // Số lượng đếm thực tế (>= 0)
    public string Note { get; set; } = string.Empty; // Bắt buộc
}
