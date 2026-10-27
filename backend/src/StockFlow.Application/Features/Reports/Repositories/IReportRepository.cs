using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Reports.Repositories;

public interface IReportRepository
{
    // Revenue
    Task<IEnumerable<RevenueDataPoint>> GetRevenueDataPointsAsync(
        ReportDateRangeQuery query, CancellationToken ct = default);

    // Sales Overview
    Task<IEnumerable<(OrderStatus Status, int Count)>> GetOrderStatusCountsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);

    // Top Products (join OrderItem + Product)
    Task<IEnumerable<TopProductItem>> GetTopProductsAsync(
        DateTime? from, DateTime? to, int top, CancellationToken ct = default);

    // Inventory Status (join Inventory + Product)
    Task<IEnumerable<InventoryStatusItem>> GetInventoryStatusAsync(
        CancellationToken ct = default);

    // Purchase Summary (join PurchaseOrder + Supplier)
    Task<IEnumerable<PurchaseBySupplierItem>> GetPurchaseBySupplierAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<(int Total, int Received, int Pending, decimal TotalAmount)> GetPurchaseSummaryCountsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);

    // Payment Breakdown
    Task<IEnumerable<PaymentMethodStat>> GetPaymentByMethodAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<IEnumerable<PaymentStatusStat>> GetPaymentByStatusAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);

    // Customer Insights
    Task<IEnumerable<TopCustomerItem>> GetTopCustomersAsync(
        DateTime? from, DateTime? to, int top, CancellationToken ct = default);
    Task<int> GetNewCustomersCountAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<int> GetTotalCustomersCountAsync(CancellationToken ct = default);
    Task<int> GetTotalCompletedOrdersCountAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default);

    // XNT Warehouse Analytics
    Task<MonthlyXntComboDto> GetMonthlyXntComboAsync(CancellationToken ct = default);
    Task<CategoryDistributionDto> GetCategoryDistributionAsync(CancellationToken ct = default);
    Task<IEnumerable<RecentTransactionItem>> GetRecentTransactionsAsync(int limit = 6, CancellationToken ct = default);
    Task<(decimal InflowValue, int InflowQty, int InflowCount)> GetPeriodInflowStatsAsync(DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<(decimal OutflowValue, int OutflowQty, int OutflowCount, decimal GrossProfit)> GetPeriodOutflowStatsAsync(DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<(decimal TotalValue, int TotalQty, int TotalProducts, int SafeProducts, int LowProducts, int ZeroProducts)> GetCurrentInventoryValueStatsAsync(CancellationToken ct = default);
    Task<XntSummaryReportDto> GetXntSummaryReportAsync(DateTime fromDate, DateTime toDate, int? categoryId = null, string? searchTerm = null, CancellationToken ct = default);
}
