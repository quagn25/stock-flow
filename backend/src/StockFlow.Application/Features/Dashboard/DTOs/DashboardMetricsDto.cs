namespace StockFlow.Application.Features.Dashboard.DTOs;

public class DashboardMetricsDto
{
    public int TotalCustomers { get; set; }
    public int PendingOrders { get; set; }
    public int ProcessingOrders { get; set; }
    public int CompletedOrders { get; set; }
    public decimal TotalRevenue { get; set; }
    public int LowStockProducts { get; set; }
}
