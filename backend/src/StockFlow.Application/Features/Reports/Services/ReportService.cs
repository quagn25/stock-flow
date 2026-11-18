using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Application.Features.Reports.Repositories;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Reports.Services;

public class ReportService : IReportService
{
    private readonly IReportRepository _reportRepository;

    public ReportService(IReportRepository reportRepository)
    {
        _reportRepository = reportRepository;
    }

    public async Task<Result<RevenueReportDto>> GetRevenueReportAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var dataPoints = (await _reportRepository.GetRevenueDataPointsAsync(query, ct)).ToList();
        var totalRevenue = dataPoints.Sum(d => d.Revenue);
        var totalOrders = dataPoints.Sum(d => d.OrderCount);
        var aov = totalOrders > 0 ? Math.Round(totalRevenue / totalOrders, 2) : 0;

        var dto = new RevenueReportDto
        {
            DataPoints = dataPoints,
            TotalRevenue = totalRevenue,
            TotalOrders = totalOrders,
            AverageOrderValue = aov
        };

        return Result.Success(dto);
    }

    public async Task<Result<SalesOverviewDto>> GetSalesOverviewAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var statusCounts = (await _reportRepository.GetOrderStatusCountsAsync(query.FromDate, query.ToDate, ct)).ToList();
        var totalOrders = statusCounts.Sum(s => s.Count);

        var completedOrders = statusCounts.FirstOrDefault(s => s.Status == OrderStatus.Completed).Count;
        var cancelledOrders = statusCounts.FirstOrDefault(s => s.Status == OrderStatus.Cancelled).Count;
        var pendingOrders = statusCounts.FirstOrDefault(s => s.Status == OrderStatus.Pending).Count;
        var cancellationRate = totalOrders > 0
            ? Math.Round((decimal)cancelledOrders * 100 / totalOrders, 2)
            : 0;

        var breakdown = statusCounts.Select(s => new OrderStatusBreakdown
        {
            Status = s.Status.ToString(),
            Count = s.Count,
            Percentage = totalOrders > 0 ? Math.Round((decimal)s.Count * 100 / totalOrders, 2) : 0
        }).ToList();

        // Get total revenue for completed orders in period
        var revenuePoints = await _reportRepository.GetRevenueDataPointsAsync(query, ct);
        var totalRevenue = revenuePoints.Sum(r => r.Revenue);

        var dto = new SalesOverviewDto
        {
            TotalOrders = totalOrders,
            CompletedOrders = completedOrders,
            CancelledOrders = cancelledOrders,
            PendingOrders = pendingOrders,
            TotalRevenue = totalRevenue,
            CancellationRate = cancellationRate,
            StatusBreakdown = breakdown
        };

        return Result.Success(dto);
    }

    public async Task<Result<TopProductsReportDto>> GetTopProductsAsync(
        ReportDateRangeQuery query, int top = 10, CancellationToken ct = default)
    {
        if (top <= 0) top = 10;
        var products = (await _reportRepository.GetTopProductsAsync(query.FromDate, query.ToDate, top, ct)).ToList();

        return Result.Success(new TopProductsReportDto
        {
            Products = products
        });
    }

    public async Task<Result<InventoryReportDto>> GetInventoryReportAsync(CancellationToken ct = default)
    {
        var items = (await _reportRepository.GetInventoryStatusAsync(ct)).ToList();
        var totalProducts = items.Count;
        var lowStockCount = items.Count(i => i.StockStatus == "Low");
        var outOfStockCount = items.Count(i => i.StockStatus == "OutOfStock");
        var healthyStockCount = items.Count(i => i.StockStatus == "Healthy");

        var dto = new InventoryReportDto
        {
            TotalProducts = totalProducts,
            LowStockCount = lowStockCount,
            OutOfStockCount = outOfStockCount,
            HealthyStockCount = healthyStockCount,
            Items = items
        };

        return Result.Success(dto);
    }

    public async Task<Result<PurchaseSummaryDto>> GetPurchaseSummaryAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var (total, received, pending, totalAmount) = await _reportRepository.GetPurchaseSummaryCountsAsync(query.FromDate, query.ToDate, ct);
        var bySupplier = (await _reportRepository.GetPurchaseBySupplierAsync(query.FromDate, query.ToDate, ct)).ToList();

        var dto = new PurchaseSummaryDto
        {
            TotalPurchaseOrders = total,
            ReceivedCount = received,
            PendingCount = pending,
            TotalPurchaseAmount = totalAmount,
            BySupplier = bySupplier
        };

        return Result.Success(dto);
    }

    public async Task<Result<PaymentBreakdownDto>> GetPaymentBreakdownAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var byMethod = (await _reportRepository.GetPaymentByMethodAsync(query.FromDate, query.ToDate, ct)).ToList();
        var byStatus = (await _reportRepository.GetPaymentByStatusAsync(query.FromDate, query.ToDate, ct)).ToList();
        var totalPaid = byStatus.Where(s => s.Status == "Paid").Sum(s => s.Amount);

        var dto = new PaymentBreakdownDto
        {
            TotalPaidAmount = totalPaid,
            ByMethod = byMethod,
            ByStatus = byStatus
        };

        return Result.Success(dto);
    }

    public async Task<Result<CustomerInsightsDto>> GetCustomerInsightsAsync(
        ReportDateRangeQuery query, int top = 10, CancellationToken ct = default)
    {
        if (top <= 0) top = 10;
        var totalCustomers = await _reportRepository.GetTotalCustomersCountAsync(ct);
        var newCustomers = await _reportRepository.GetNewCustomersCountAsync(query.FromDate, query.ToDate, ct);
        var topCustomers = (await _reportRepository.GetTopCustomersAsync(query.FromDate, query.ToDate, top, ct)).ToList();
        var completedOrders = await _reportRepository.GetTotalCompletedOrdersCountAsync(query.FromDate, query.ToDate, ct);

        var avgOrders = totalCustomers > 0
            ? Math.Round((decimal)completedOrders / totalCustomers, 2)
            : 0;

        var dto = new CustomerInsightsDto
        {
            TotalCustomers = totalCustomers,
            NewCustomersInPeriod = newCustomers,
            AverageOrdersPerCustomer = avgOrders,
            TopCustomers = topCustomers
        };

        return Result.Success(dto);
    }

    public async Task<Result<MonthlyXntComboDto>> GetMonthlyXntComboAsync(CancellationToken ct = default)
    {
        var result = await _reportRepository.GetMonthlyXntComboAsync(ct);
        return Result.Success(result);
    }

    public async Task<Result<CategoryDistributionDto>> GetCategoryDistributionAsync(CancellationToken ct = default)
    {
        var result = await _reportRepository.GetCategoryDistributionAsync(ct);
        return Result.Success(result);
    }

    public async Task<Result<IEnumerable<RecentTransactionItem>>> GetRecentTransactionsAsync(int limit = 6, CancellationToken ct = default)
    {
        var result = await _reportRepository.GetRecentTransactionsAsync(limit, ct);
        return Result.Success(result);
    }

    public async Task<Result<XntSummaryReportDto>> GetXntSummaryReportAsync(XntReportQuery query, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var from = query.FromDate ?? new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = query.ToDate ?? now;

        if (from > to)
        {
            (from, to) = (to, from);
        }

        var result = await _reportRepository.GetXntSummaryReportAsync(from, to, query.CategoryId, query.SearchTerm, ct);
        return Result.Success(result);
    }
}
