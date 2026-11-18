namespace StockFlow.Application.Features.Reports.DTOs;

public class TopProductItem
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public int TotalQuantitySold { get; set; }
    public decimal TotalRevenue { get; set; }
    public int OrderCount { get; set; }
}

public class TopProductsReportDto
{
    public IEnumerable<TopProductItem> Products { get; set; } = [];
}
