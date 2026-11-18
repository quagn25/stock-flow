namespace StockFlow.Application.Features.Reports.DTOs;

public class RevenueDataPoint
{
    public string Period { get; set; } = string.Empty;
    public decimal Revenue { get; set; }
    public int OrderCount { get; set; }
}

public class RevenueReportDto
{
    public IEnumerable<RevenueDataPoint> DataPoints { get; set; } = [];
    public decimal TotalRevenue { get; set; }
    public int TotalOrders { get; set; }
    public decimal AverageOrderValue { get; set; }
}
