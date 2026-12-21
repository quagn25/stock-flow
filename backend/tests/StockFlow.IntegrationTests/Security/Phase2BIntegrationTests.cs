using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Persistence;
using StockFlow.Infrastructure.Persistence.Repositories;

namespace StockFlow.IntegrationTests.Security;

public class Phase2BIntegrationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task GenerateOrderCodeAsync_After9999_Returns10001When10000Exists()
    {
        var opts = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"OrderCodeTest-{Guid.NewGuid():N}")
            .Options;
        await using var db = new AppDbContext(opts);
        var datePart = DateTime.UtcNow.ToString("yyyyMMdd");
        db.Orders.Add(new Order($"ORD-{datePart}-9999", 1, "A", "0901", "Addr"));
        db.Orders.Add(new Order($"ORD-{datePart}-10000", 1, "B", "0902", "Addr"));
        await db.SaveChangesAsync();

        var repo = new OrderRepository(db);
        var next = await repo.GenerateOrderCodeAsync();

        Assert.Equal($"ORD-{datePart}-10001", next);
    }

    [Fact]
    public void CouponConfiguration_AndPaymentConfiguration_HaveConcurrencyTokens()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var couponTimesUsed = db.Model.FindEntityType(typeof(Coupon))?.FindProperty(nameof(Coupon.TimesUsed));
        Assert.True(couponTimesUsed?.IsConcurrencyToken);

        var paymentStatus = db.Model.FindEntityType(typeof(Payment))?.FindProperty(nameof(Payment.Status));
        Assert.True(paymentStatus?.IsConcurrencyToken);
    }
}
