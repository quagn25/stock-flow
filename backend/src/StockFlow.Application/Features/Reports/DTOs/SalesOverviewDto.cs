namespace StockFlow.Application.Features.Reports.DTOs;

public class OrderStatusBreakdown
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal Percentage { get; set; }
}

public class SalesOverviewDto
{
    public int TotalOrders { get; set; }
    public int CompletedOrders { get; set; }
    public int CancelledOrders { get; set; }
    public int PendingOrders { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal CancellationRate { get; set; }
    public IEnumerable<OrderStatusBreakdown> StatusBreakdown { get; set; } = [];
}
