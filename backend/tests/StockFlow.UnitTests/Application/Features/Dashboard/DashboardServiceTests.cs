using System;
using System.Collections.Generic;
using System.Linq.Expressions;
using System.Threading;
using System.Threading.Tasks;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Dashboard.Services;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reports.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Dashboard;

[Trait("Feature", "Dashboard")]
public class DashboardServiceTests
{
    private readonly Mock<ICustomerRepository> _customerRepoMock = new();
    private readonly Mock<IOrderRepository> _orderRepoMock = new();
    private readonly Mock<IProductRepository> _productRepoMock = new();
    private readonly Mock<IRepository<DomainInventory, int>> _inventoryRepoMock = new();
    private readonly Mock<IReportRepository> _reportRepoMock = new();
    private readonly DashboardService _service;

    public DashboardServiceTests()
    {
        _service = new DashboardService(
            _customerRepoMock.Object,
            _orderRepoMock.Object,
            _productRepoMock.Object,
            _inventoryRepoMock.Object,
            _reportRepoMock.Object);
    }

    [Fact]
    public async Task GetAdminMetricsAsync_CalculatesXntMetricsCorrectly()
    {
        // Arrange
        _customerRepoMock.Setup(c => c.CountAsync(null, It.IsAny<CancellationToken>()))
            .ReturnsAsync(150);

        _orderRepoMock.Setup(o => o.CountAsync(It.IsAny<Expression<Func<Order, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Expression<Func<Order, bool>> expr, CancellationToken ct) => 10);

        var order1 = new Order("ORD-001", 1, "KH A", "0901234567", "Hà Nội");
        order1.AddItem(1, 2, 50000m);
        order1.CalculateTotal();
        _orderRepoMock.Setup(o => o.GetListAsync(It.IsAny<Expression<Func<Order, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Order> { order1 });

        _reportRepoMock.Setup(r => r.GetCurrentInventoryValueStatsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync((180000000m, 1200, 50, 45, 4, 1)); // 45 safe, 4 low, 1 zero

        _reportRepoMock.Setup(r => r.GetPeriodInflowStatsAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((60000000m, 500, 8)); // 60Tr nhập, 500 đơn vị, 8 phiếu

        _reportRepoMock.Setup(r => r.GetPeriodOutflowStatsAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((100000000m, 400, 25, 35000000m)); // 100Tr xuất, 400 đơn vị, 25 đơn, 35Tr lãi gộp

        // Act
        var result = await _service.GetAdminMetricsAsync("month");

        // Assert
        Assert.True(result.IsSuccess);
        var metrics = result.Value;

        Assert.Equal(150, metrics.TotalCustomers);
        Assert.Equal(100000m, metrics.TotalRevenue);
        Assert.Equal(180000000m, metrics.CurrentInventoryValue);
        Assert.Equal(1200, metrics.TotalStockQuantity);
        Assert.Equal(50, metrics.TotalProducts);
        Assert.Equal(45, metrics.SafeStockProducts);
        Assert.Equal(5, metrics.LowStockProducts); // 4 low + 1 zero
        Assert.Equal(1, metrics.OutOfStockProducts);
        Assert.Equal(90.0, metrics.SafeStockRatio); // 45/50 = 90%

        Assert.Equal(60000000m, metrics.PeriodInflowValue);
        Assert.Equal(500, metrics.PeriodInflowQuantity);
        Assert.Equal(8, metrics.PeriodInflowCount);

        Assert.Equal(100000000m, metrics.PeriodOutflowValue);
        Assert.Equal(400, metrics.PeriodOutflowQuantity);
        Assert.Equal(25, metrics.PeriodOutflowCount);

        Assert.Equal(35000000m, metrics.PeriodGrossProfit);
        Assert.Equal(35.0, metrics.PeriodProfitMargin); // 35M / 100M = 35%
        Assert.Equal(33, metrics.PeriodDocumentCount); // 8 + 25 = 33
    }
}
