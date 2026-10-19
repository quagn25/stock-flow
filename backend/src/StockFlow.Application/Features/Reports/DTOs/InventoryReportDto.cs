namespace StockFlow.Application.Features.Reports.DTOs;

public class InventoryStatusItem
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string SKU { get; set; } = string.Empty;
    public int CurrentQuantity { get; set; }
    public int MinimumStock { get; set; }
    public string StockStatus { get; set; } = string.Empty; // "Healthy", "Low", "OutOfStock"
}

public class InventoryReportDto
{
    public int TotalProducts { get; set; }
    public int LowStockCount { get; set; }
    public int OutOfStockCount { get; set; }
    public int HealthyStockCount { get; set; }
    public IEnumerable<InventoryStatusItem> Items { get; set; } = [];
}
