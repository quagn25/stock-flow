using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Persistence;
using StockFlow.Infrastructure.Persistence.Repositories;
using StockFlow.Infrastructure.Persistence.Seed;

namespace StockFlow.IntegrationTests.Seed;

public class ProductSeederTests
{
    private sealed class TestInMemoryAppDbContext(DbContextOptions<AppDbContext> options) : AppDbContext(options)
    {
        public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            foreach (var entry in ChangeTracker.Entries<Inventory>()
                .Where(e => e.State == EntityState.Added && e.Property(nameof(Inventory.Version)).CurrentValue == null))
            {
                entry.Property(nameof(Inventory.Version)).CurrentValue = BitConverter.GetBytes(DateTime.UtcNow.Ticks);
            }

            foreach (var entry in ChangeTracker.Entries<InventoryBatch>()
                .Where(e => e.State == EntityState.Added && e.Property(nameof(InventoryBatch.Version)).CurrentValue == null))
            {
                entry.Property(nameof(InventoryBatch.Version)).CurrentValue = BitConverter.GetBytes(DateTime.UtcNow.Ticks);
            }

            return base.SaveChangesAsync(cancellationToken);
        }
    }

    private static AppDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new TestInMemoryAppDbContext(options);
    }

    private static string FindRepoRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir != null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "docs", "Mau_Du_Lieu_Sieu_Thi_Mini_StockFlow.xlsx")))
                return dir.FullName;
            dir = dir.Parent;
        }

        return @"D:\QuangBui\CodeCode\Hoc\LearnCSharp\stock-flow";
    }

    [Fact]
    public async Task SeedProductsAsync_SeedsCompleteConsistentMiniSupermarketDataset_AndIsIdempotent()
    {
        await using var context = CreateInMemoryContext($"SeedTest_{Guid.NewGuid():N}");

        // Khởi tạo 3 roles nền tương tự RoleSeeder
        context.Roles.AddRange(
            new Role { Id = Guid.NewGuid(), Name = "Admin", NormalizedName = "ADMIN" },
            new Role { Id = Guid.NewGuid(), Name = "Staff", NormalizedName = "STAFF" },
            new Role { Id = Guid.NewGuid(), Name = "Customer", NormalizedName = "CUSTOMER" });
        await context.SaveChangesAsync();

        await ProductSeeder.SeedProductsAsync(
            context,
            adminPassword: "TestAdmin!Password123",
            customerPassword: "TestCustomer!Password123");

        // Kiểm tra số lượng các thực thể chính
        Assert.Equal(6, await context.Categories.CountAsync());
        Assert.Equal(5, await context.Suppliers.CountAsync());
        Assert.Equal(30, await context.Products.CountAsync());
        Assert.Equal(30, await context.Inventories.CountAsync());
        Assert.Equal(30, await context.SupplierProducts.CountAsync());
        Assert.Equal(4, await context.Coupons.CountAsync());
        Assert.Equal(12, await context.PurchaseOrders.CountAsync());
        Assert.Equal(50, await context.Orders.CountAsync());
        Assert.Equal(50, await context.Payments.CountAsync());

        // Kiểm tra có khách lẻ POS KH-RETAIL và khách thân thiết
        Assert.True(await context.Customers.AnyAsync(c => c.CustomerCode == "KH-RETAIL"));
        Assert.True(await context.Customers.CountAsync() >= 7);

        // Kiểm tra đa dạng trạng thái lô hàng FEFO (Active, Depleted, Expired, Quarantined)
        var batches = await context.InventoryBatches.ToListAsync();
        Assert.Contains(batches, b => b.Status == BatchStatus.Active);
        Assert.Contains(batches, b => b.Status == BatchStatus.Depleted);
        Assert.Contains(batches, b => b.Status == BatchStatus.Expired);
        Assert.Contains(batches, b => b.Status == BatchStatus.Quarantined);

        // Kiểm tra kiểm kê lệch (AdjustmentIn / AdjustmentOut) và hoàn tồn hủy đơn
        var transactions = await context.InventoryTransactions.ToListAsync();
        Assert.Contains(transactions, t => t.Type == TransactionType.AdjustmentOut);
        Assert.Contains(transactions, t => t.Type == TransactionType.AdjustmentIn);
        Assert.Contains(transactions, t => t.Type == TransactionType.OrderCancellationRestock);

        // Đối soát toán học 100%: Inventory.Quantity == SUM(Transaction) == SUM(Active Batches)
        var inventories = await context.Inventories.Include(i => i.Product).ToListAsync();
        foreach (var inv in inventories)
        {
            var txNet = transactions.Where(t => t.ProductId == inv.ProductId).Sum(t => t.QuantityChange);
            var activeBatchQty = batches
                .Where(b => b.ProductId == inv.ProductId && b.Status == BatchStatus.Active)
                .Sum(b => b.Quantity);

            Assert.Equal(txNet, inv.Quantity);
            Assert.Equal(activeBatchQty, inv.Quantity);
            Assert.True(inv.AvailableQuantity >= 0);
        }

        // Kiểm tra kịch bản hết hàng & cảnh báo tồn thấp
        Assert.Contains(inventories, i => i.Quantity == 0);
        Assert.True(inventories.Count(i => i.Quantity <= i.MinimumStock) >= 5);

        // Kiểm tra tính bất biến khi chạy --seed lần 2 (idempotent)
        await ProductSeeder.SeedProductsAsync(
            context,
            adminPassword: "TestAdmin!Password123",
            customerPassword: "TestCustomer!Password123");

        Assert.Equal(30, await context.Products.CountAsync());
        Assert.Equal(50, await context.Orders.CountAsync());
        Assert.Equal(12, await context.PurchaseOrders.CountAsync());
    }

    [Fact]
    public async Task ImportProductsFromExcelAsync_ImportsGeneratedMiniSupermarketFileWithoutErrors()
    {
        var repoRoot = FindRepoRoot();
        var excelPath = Path.Combine(repoRoot, "docs", "Mau_Du_Lieu_Sieu_Thi_Mini_StockFlow.xlsx");
        Assert.True(File.Exists(excelPath), $"Không tìm thấy file Excel mẫu tại: {excelPath}");

        await using var context = CreateInMemoryContext($"ExcelImportTest_{Guid.NewGuid():N}");
        var productRepo = new ProductRepository(context);
        var categoryRepo = new CategoryRepository(context);
        var inventoryRepo = new InventoryRepository(context);
        var batchRepo = new Repository<InventoryBatch, long>(context);
        var excelService = new ExcelService(productRepo, categoryRepo, inventoryRepo, batchRepo, context);
        var adminUserId = Guid.NewGuid();

        // Lần 1: Tạo mới 30 sản phẩm
        await using (var stream = File.OpenRead(excelPath))
        {
            var result = await excelService.ImportProductsFromExcelAsync(stream, adminUserId);
            Assert.Equal(30, result.TotalRows);
            Assert.Equal(30, result.CreatedCount);
            Assert.Equal(0, result.UpdatedCount);
            Assert.Equal(0, result.FailedCount);
        }

        // Lần 2: Upload lại file -> cập nhật 30 sản phẩm, không lỗi, không trùng lặp
        await using (var stream2 = File.OpenRead(excelPath))
        {
            var result2 = await excelService.ImportProductsFromExcelAsync(stream2, adminUserId);
            Assert.Equal(30, result2.TotalRows);
            Assert.Equal(0, result2.CreatedCount);
            Assert.Equal(30, result2.UpdatedCount);
            Assert.Equal(0, result2.FailedCount);
        }

        Assert.Equal(6, await context.Categories.CountAsync());
        Assert.Equal(30, await context.Products.CountAsync());
        Assert.Equal(29, await context.InventoryBatches.CountAsync()); // 29 SP có tồn đầu > 0 (RAU-NAMDUI-04 tồn = 0)
        var txs = await context.InventoryTransactions.ToListAsync();
        Assert.All(txs, tx => Assert.Equal(adminUserId, tx.CreatedByUserId));
    }
}
