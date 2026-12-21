using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;
using StockFlow.Infrastructure.Persistence.Repositories;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.IntegrationTests.Security;

public class Phase4IntegrationTests
{
    private static AppDbContext CreateDb()
    {
        var opts = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"Phase4ReportDb-{Guid.NewGuid():N}")
            .Options;
        return new AppDbContext(opts);
    }

    [Fact]
    public async Task ReportRepository_ToDateMidnight_IncludesOrdersCreatedLaterThatDay()
    {
        await using var db = CreateDb();
        var cat = new Category("Sữa");
        db.Categories.Add(cat);
        await db.SaveChangesAsync();

        var order = new Order("ORD-DAY", 1, "A", "0901", "Addr");
        order.AddItem(1, 1, 100000, 60000);
        order.CalculateTotal();
        order.Confirm();
        order.StartProcessing();
        order.Ship();
        order.Complete();
        typeof(BaseEntity<long>).GetProperty("CreatedAt")?.SetValue(order, new DateTime(2026, 12, 21, 15, 30, 0, DateTimeKind.Utc));
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var repo = new ReportRepository(db);
        var points = (await repo.GetRevenueDataPointsAsync(new ReportDateRangeQuery
        {
            FromDate = new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc),
            ToDate = new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc),
            GroupBy = GroupByPeriod.Day
        })).ToList();

        Assert.Single(points);
        Assert.Equal(100000m, points[0].Revenue);
    }

    [Fact]
    public async Task ReportRepository_GetPeriodOutflowStats_UsesOrderItemUnitCostSnapshot()
    {
        await using var db = CreateDb();
        var cat = new Category("Sữa");
        db.Categories.Add(cat);
        await db.SaveChangesAsync();

        var prod = new Product("SKU-WAC", "Sữa", 200m, 150m, cat.Id); // current CostPrice rose to 150
        db.Products.Add(prod);
        await db.SaveChangesAsync();

        var order = new Order("ORD-WAC", 1, "A", "0901", "Addr");
        order.AddItem(prod.Id, 1, 200m, unitCost: 100m); // historical snapshot was 100
        order.CalculateTotal();
        order.Confirm();
        order.StartProcessing();
        order.Ship();
        order.Complete();
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var repo = new ReportRepository(db);
        var (outVal, _, _, profit) = await repo.GetPeriodOutflowStatsAsync(null, null);

        Assert.Equal(200m, outVal);
        Assert.Equal(100m, profit); // 200 - 100 snapshot, NOT 200 - 150 live CostPrice
    }

    [Fact]
    public async Task ReportRepository_XntSummary_DoesNotFabricateRevenueForManualIssue_AndIncludesInactiveWithTx()
    {
        await using var db = CreateDb();
        var cat = new Category("Hàng hóa");
        db.Categories.Add(cat);
        await db.SaveChangesAsync();

        var prod = new Product("SKU-INACT", "SP Ngừng bán", 50000m, 30000m, cat.Id);
        prod.Deactivate();
        db.Products.Add(prod);
        await db.SaveChangesAsync();

        var inv = new DomainInventory(prod.Id);
        inv.AddStock(5);
        typeof(DomainInventory).GetProperty("Version")?.SetValue(inv, new byte[] { 1, 2, 3, 4, 5, 6, 7, 8 });
        db.Inventories.Add(inv);

        var tx = new InventoryTransaction(prod.Id, TransactionType.ManualIssue, -2, 5, Guid.NewGuid(), note: "Hủy hỏng");
        typeof(BaseEntity<long>).GetProperty("CreatedAt")?.SetValue(tx, new DateTime(2026, 12, 21, 10, 0, 0, DateTimeKind.Utc));
        db.InventoryTransactions.Add(tx);
        await db.SaveChangesAsync();

        var repo = new ReportRepository(db);
        var xnt = await repo.GetXntSummaryReportAsync(
            new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc),
            new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc));

        var item = Assert.Single(xnt.Items);
        Assert.Equal(prod.Id, item.ProductId);
        Assert.Equal(2, item.OutflowQuantity);
        Assert.Equal(0m, item.OutflowRevenue); // no fake sales revenue for ManualIssue
    }
}
