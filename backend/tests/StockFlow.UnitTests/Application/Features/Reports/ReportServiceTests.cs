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

    [Fact]
    public async Task GetMonthlyXntComboAsync_ReturnsDataFromRepository()
    {
        var expected = new MonthlyXntComboDto
        {
            TotalInflow12Months = 50000000m,
            TotalOutflow12Months = 80000000m,
            TotalGrossProfit12Months = 30000000m,
            DataPoints = new List<MonthlyXntDataPoint>
            {
                new() { Month = "T10/26", InflowValue = 50000000m, OutflowValue = 80000000m, GrossProfit = 30000000m }
            }
        };

        _repoMock.Setup(r => r.GetMonthlyXntComboAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var result = await _service.GetMonthlyXntComboAsync();

        Assert.True(result.IsSuccess);
        Assert.Equal(50000000m, result.Value.TotalInflow12Months);
        Assert.Equal(80000000m, result.Value.TotalOutflow12Months);
        Assert.Equal(30000000m, result.Value.TotalGrossProfit12Months);
        Assert.Single(result.Value.DataPoints);
    }

    [Fact]
    public async Task GetCategoryDistributionAsync_ReturnsDataFromRepository()
    {
        var expected = new CategoryDistributionDto
        {
            GrandTotalValue = 100000000m,
            GrandTotalQuantity = 500,
            Items = new List<CategoryDistributionItem>
            {
                new() { CategoryId = 1, CategoryName = "Rau củ", TotalQuantity = 300, TotalValue = 60000000m, Percentage = 60 },
                new() { CategoryId = 2, CategoryName = "Trái cây", TotalQuantity = 200, TotalValue = 40000000m, Percentage = 40 }
            }
        };

        _repoMock.Setup(r => r.GetCategoryDistributionAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var result = await _service.GetCategoryDistributionAsync();

        Assert.True(result.IsSuccess);
        Assert.Equal(100000000m, result.Value.GrandTotalValue);
        Assert.Equal(2, result.Value.Items.Count);
    }

    [Fact]
    public async Task GetRecentTransactionsAsync_ReturnsDataFromRepository()
    {
        var expected = new List<RecentTransactionItem>
        {
            new() { Id = "1", Code = "PO-001", Type = "in", PartnerName = "NCC A", ItemCount = 2, TotalAmount = 10000000m, CreatedAt = DateTime.UtcNow },
            new() { Id = "2", Code = "ORD-001", Type = "out", PartnerName = "KH B", ItemCount = 1, TotalAmount = 500000m, CreatedAt = DateTime.UtcNow }
        };

        _repoMock.Setup(r => r.GetRecentTransactionsAsync(6, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var result = await _service.GetRecentTransactionsAsync(6);

        Assert.True(result.IsSuccess);
        Assert.Equal(2, result.Value.Count());
    }

    [Fact]
    public async Task GetXntSummaryReportAsync_ReturnsReportFromRepository()
    {
        var from = new DateTime(2026, 10, 1, 0, 0, 0, DateTimeKind.Utc);
        var to = new DateTime(2026, 10, 31, 23, 59, 59, DateTimeKind.Utc);
        var query = new XntReportQuery { FromDate = from, ToDate = to };

        var expected = new XntSummaryReportDto
        {
            FromDate = from,
            ToDate = to,
            TotalProducts = 1,
            TotalBeginningQuantity = 10,
            TotalBeginningValue = 100000m,
            TotalInflowQuantity = 20,
            TotalInflowValue = 200000m,
            TotalOutflowQuantity = 15,
            TotalOutflowValue = 150000m,
            TotalOutflowRevenue = 225000m,
            TotalEndingQuantity = 15,
            TotalEndingValue = 150000m,
            TotalGrossProfit = 75000m,
            AverageProfitMargin = 33.3,
            Items = new List<XntReportItemDto>
            {
                new()
                {
                    ProductId = 1,
                    ProductCode = "SKU-01",
                    ProductName = "Cải Bó Xôi",
                    CategoryName = "Rau Củ",
                    Unit = "Kg",
                    CostPrice = 10000m,
                    SellingPrice = 15000m,
                    BeginningQuantity = 10,
                    BeginningValue = 100000m,
                    InflowQuantity = 20,
                    InflowValue = 200000m,
                    OutflowQuantity = 15,
                    OutflowValue = 150000m,
                    OutflowRevenue = 225000m,
                    EndingQuantity = 15,
                    EndingValue = 150000m,
                    GrossProfit = 75000m,
                    GrossProfitMargin = 33.3
                }
            }
        };

        _repoMock.Setup(r => r.GetXntSummaryReportAsync(from, to, null, null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(expected);

        var result = await _service.GetXntSummaryReportAsync(query);

        Assert.True(result.IsSuccess);
        Assert.Equal(1, result.Value.TotalProducts);
        Assert.Equal(10, result.Value.TotalBeginningQuantity);
        Assert.Equal(20, result.Value.TotalInflowQuantity);
        Assert.Equal(15, result.Value.TotalOutflowQuantity);
        Assert.Equal(15, result.Value.TotalEndingQuantity);
        Assert.Equal(75000m, result.Value.TotalGrossProfit);
    }
}
