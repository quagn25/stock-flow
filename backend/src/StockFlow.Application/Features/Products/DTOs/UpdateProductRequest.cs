namespace StockFlow.Application.Features.Products.DTOs;

public class UpdateProductRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal CostPrice { get; set; }
    public int CategoryId { get; set; }
    public string? ImageUrl { get; set; }
    public string? Unit { get; set; }
    public string? Barcode { get; set; }
}
