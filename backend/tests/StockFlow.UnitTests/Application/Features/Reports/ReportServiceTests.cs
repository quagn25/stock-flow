using Moq;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Application.Features.Reports.Repositories;
using StockFlow.Application.Features.Reports.Services;
using StockFlow.Application.Features.Reports.Strategies;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Reports;

public class ReportServiceTests
{
    private readonly Mock<IReportRepository> _repoMock;
    private readonly ReportService _service;

    public ReportServiceTests()
    {
        _repoMock = new Mock<IReportRepository>();
        _service = new ReportService(_repoMock.Object);
    }

    [Fact]
    public async Task GetRevenueReportAsync_CalculatesTotalsAndAovCorrectly()
    {
        var query = new ReportDateRangeQuery { GroupBy = GroupByPeriod.Month };
        var dataPoints = new List<RevenueDataPoint>
        {
            new() { Period = "2026-01", Revenue = 1000000m, OrderCount = 5 },
            new() { Period = "2026-02", Revenue = 2000000m, OrderCount = 5 }
        };

        _repoMock.Setup(r => r.GetRevenueDataPointsAsync(query, It.IsAny<CancellationToken>()))
            .ReturnsAsync(dataPoints);

        var result = await _service.GetRevenueReportAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(3000000m, result.Value.TotalRevenue);
        Assert.Equal(10, result.Value.TotalOrders);
        Assert.Equal(300000m, result.Value.AverageOrderValue);
        Assert.Equal(2, result.Value.DataPoints.Count());
    }

    [Fact]
    public async Task GetRevenueReportAsync_WhenNoData_ReturnsZeroAov()
    {
        var query = new ReportDateRangeQuery();
        _repoMock.Setup(r => r.GetRevenueDataPointsAsync(query, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);

        var result = await _service.GetRevenueReportAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(0m, result.Value.TotalRevenue);
        Assert.Equal(0, result.Value.TotalOrders);
        Assert.Equal(0m, result.Value.AverageOrderValue);
        Assert.Empty(result.Value.DataPoints);
    }

    [Fact]
    public async Task GetSalesOverviewAsync_CalculatesCancellationRateAndBreakdown()
    {
        var query = new ReportDateRangeQuery();
        var statusCounts = new List<(OrderStatus Status, int Count)>
        {
            (OrderStatus.Completed, 8),
            (OrderStatus.Cancelled, 2)
        };

        _repoMock.Setup(r => r.GetOrderStatusCountsAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync(statusCounts);

        _repoMock.Setup(r => r.GetRevenueDataPointsAsync(query, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new RevenueDataPoint { Period = "2026-01", Revenue = 500000m, OrderCount = 8 }]);

        var result = await _service.GetSalesOverviewAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(10, result.Value.TotalOrders);
        Assert.Equal(8, result.Value.CompletedOrders);
        Assert.Equal(2, result.Value.CancelledOrders);
        Assert.Equal(20m, result.Value.CancellationRate);
        Assert.Equal(500000m, result.Value.TotalRevenue);
        Assert.Equal(2, result.Value.StatusBreakdown.Count());
    }

    [Fact]
    public async Task GetTopProductsAsync_ReturnsTopProducts()
    {
        var query = new ReportDateRangeQuery();
        var products = new List<TopProductItem>
        {
            new() { ProductId = 1, ProductName = "Laptop", SKU = "LAP01", TotalQuantitySold = 10, TotalRevenue = 10000000m, OrderCount = 5 }
        };

        _repoMock.Setup(r => r.GetTopProductsAsync(query.FromDate, query.ToDate, 5, It.IsAny<CancellationToken>()))
            .ReturnsAsync(products);

        var result = await _service.GetTopProductsAsync(query, top: 5);

        Assert.True(result.IsSuccess);
        Assert.Single(result.Value.Products);
        Assert.Equal("Laptop", result.Value.Products.First().ProductName);
    }

    [Fact]
    public async Task GetInventoryReportAsync_CountsStockStatusesCorrectly()
    {
        var items = new List<InventoryStatusItem>
        {
            new() { ProductId = 1, StockStatus = "Healthy" },
            new() { ProductId = 2, StockStatus = "Low" },
            new() { ProductId = 3, StockStatus = "OutOfStock" }
        };

        _repoMock.Setup(r => r.GetInventoryStatusAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(items);

        var result = await _service.GetInventoryReportAsync();

        Assert.True(result.IsSuccess);
        Assert.Equal(3, result.Value.TotalProducts);
        Assert.Equal(1, result.Value.HealthyStockCount);
        Assert.Equal(1, result.Value.LowStockCount);
        Assert.Equal(1, result.Value.OutOfStockCount);
    }

    [Fact]
    public async Task GetPurchaseSummaryAsync_MapsCorrectly()
    {
        var query = new ReportDateRangeQuery();
        _repoMock.Setup(r => r.GetPurchaseSummaryCountsAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync((10, 7, 3, 5000000m));

        _repoMock.Setup(r => r.GetPurchaseBySupplierAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new PurchaseBySupplierItem { SupplierId = 1, SupplierName = "Supplier A", OrderCount = 5, TotalAmount = 2500000m }]);

        var result = await _service.GetPurchaseSummaryAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(10, result.Value.TotalPurchaseOrders);
        Assert.Equal(7, result.Value.ReceivedCount);
        Assert.Equal(3, result.Value.PendingCount);
        Assert.Equal(5000000m, result.Value.TotalPurchaseAmount);
        Assert.Single(result.Value.BySupplier);
    }

    [Fact]
    public async Task GetPaymentBreakdownAsync_CalculatesTotalPaidAmount()
    {
        var query = new ReportDateRangeQuery();
        var byMethod = new List<PaymentMethodStat>
        {
            new() { Method = "VNPay", Count = 5, Amount = 1000000m, Percentage = 100m }
        };
        var byStatus = new List<PaymentStatusStat>
        {
            new() { Status = "Paid", Count = 5, Amount = 1000000m },
            new() { Status = "Pending", Count = 2, Amount = 300000m }
        };

        _repoMock.Setup(r => r.GetPaymentByMethodAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync(byMethod);
        _repoMock.Setup(r => r.GetPaymentByStatusAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync(byStatus);

        var result = await _service.GetPaymentBreakdownAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(1000000m, result.Value.TotalPaidAmount);
        Assert.Single(result.Value.ByMethod);
        Assert.Equal(2, result.Value.ByStatus.Count());
    }

    [Fact]
    public async Task GetCustomerInsightsAsync_CalculatesAverageOrdersCorrectly()
    {
        var query = new ReportDateRangeQuery();
        _repoMock.Setup(r => r.GetTotalCustomersCountAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(10);
        _repoMock.Setup(r => r.GetNewCustomersCountAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync(3);
        _repoMock.Setup(r => r.GetTotalCompletedOrdersCountAsync(query.FromDate, query.ToDate, It.IsAny<CancellationToken>()))
            .ReturnsAsync(25);
        _repoMock.Setup(r => r.GetTopCustomersAsync(query.FromDate, query.ToDate, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new TopCustomerItem { CustomerId = 1, CustomerName = "John", OrderCount = 5, TotalSpent = 1000000m }]);

        var result = await _service.GetCustomerInsightsAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(10, result.Value.TotalCustomers);
        Assert.Equal(3, result.Value.NewCustomersInPeriod);
        Assert.Equal(2.5m, result.Value.AverageOrdersPerCustomer);
        Assert.Single(result.Value.TopCustomers);
    }

    [Theory]
    [InlineData(GroupByPeriod.Day, "2026-03-15")]
    [InlineData(GroupByPeriod.Month, "2026-03")]
    [InlineData(GroupByPeriod.Quarter, "2026-Q1")]
    [InlineData(GroupByPeriod.Year, "2026")]
    public void GroupingStrategy_FormatsCorrectly(GroupByPeriod period, string expected)
    {
        var strategy = GroupingStrategyFactory.Create(period);
        var date = new DateTime(2026, 3, 15);
        var formatted = strategy.FormatPeriodKey(date);
        Assert.Equal(expected, formatted);
    }
}
