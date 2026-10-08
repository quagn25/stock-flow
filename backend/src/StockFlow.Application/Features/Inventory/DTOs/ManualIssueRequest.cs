namespace StockFlow.Application.Features.Inventory.DTOs;

public class ManualIssueRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; } // Phải dương
    public string Note { get; set; } = string.Empty; // Bắt buộc
}
