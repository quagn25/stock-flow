namespace StockFlow.Application.Features.Dashboard.DTOs;

public class DashboardMetricsDto
{
    // Existing fields for backwards compatibility
    public int TotalCustomers { get; set; }
    public int PendingOrders { get; set; }
    public int ProcessingOrders { get; set; }
    public int CompletedOrders { get; set; }
    public decimal TotalRevenue { get; set; }
    public int LowStockProducts { get; set; }

    // XNT Warehouse Inventory Metrics
    public decimal CurrentInventoryValue { get; set; }
    public decimal PreviousInventoryValue { get; set; }
    public int TotalStockQuantity { get; set; }
    public int TotalProducts { get; set; }
    public int SafeStockProducts { get; set; }
    public int OutOfStockProducts { get; set; }
    public double SafeStockRatio { get; set; } // % an toàn kho

    // XNT Period Metrics (Inflow, Outflow, Profit, Documents)
    public decimal PeriodInflowValue { get; set; }
    public int PeriodInflowQuantity { get; set; }
    public int PeriodInflowCount { get; set; }

    public decimal PeriodOutflowValue { get; set; }
    public int PeriodOutflowQuantity { get; set; }
    public int PeriodOutflowCount { get; set; }

    public decimal PeriodGrossProfit { get; set; }
    public double PeriodProfitMargin { get; set; }
    public int PeriodDocumentCount { get; set; }
}
