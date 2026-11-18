using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Reports.DTOs;

namespace StockFlow.Application.Features.Reports.Services;

public interface IReportService
{
    Task<Result<RevenueReportDto>> GetRevenueReportAsync(
        ReportDateRangeQuery query, CancellationToken ct = default);

    Task<Result<SalesOverviewDto>> GetSalesOverviewAsync(
        ReportDateRangeQuery query, CancellationToken ct = default);

    Task<Result<TopProductsReportDto>> GetTopProductsAsync(
        ReportDateRangeQuery query, int top = 10, CancellationToken ct = default);

    Task<Result<InventoryReportDto>> GetInventoryReportAsync(
        CancellationToken ct = default);

    Task<Result<PurchaseSummaryDto>> GetPurchaseSummaryAsync(
        ReportDateRangeQuery query, CancellationToken ct = default);

    Task<Result<PaymentBreakdownDto>> GetPaymentBreakdownAsync(
        ReportDateRangeQuery query, CancellationToken ct = default);

    Task<Result<CustomerInsightsDto>> GetCustomerInsightsAsync(
        ReportDateRangeQuery query, int top = 10, CancellationToken ct = default);

    // XNT Warehouse Analytics
    Task<Result<MonthlyXntComboDto>> GetMonthlyXntComboAsync(CancellationToken ct = default);
    Task<Result<CategoryDistributionDto>> GetCategoryDistributionAsync(CancellationToken ct = default);
    Task<Result<IEnumerable<RecentTransactionItem>>> GetRecentTransactionsAsync(int limit = 6, CancellationToken ct = default);
    Task<Result<XntSummaryReportDto>> GetXntSummaryReportAsync(XntReportQuery query, CancellationToken ct = default);
}
