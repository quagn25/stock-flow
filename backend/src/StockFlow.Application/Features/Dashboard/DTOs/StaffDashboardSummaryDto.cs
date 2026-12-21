namespace StockFlow.Application.Features.Dashboard.DTOs;

/// <summary>
/// Chỉ số tác nghiệp ca trực dành cho Staff — không bao gồm doanh thu, giá vốn hay lợi nhuận.
/// </summary>
public class StaffDashboardSummaryDto
{
    public int PendingOrders { get; set; }
    public int ProcessingOrders { get; set; }
    public int LowStockProducts { get; set; }
    public int CompletedOrdersToday { get; set; }
}
