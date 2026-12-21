using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Exceptions;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Inventory;

public class FefoBatchAllocatorTests
{
    private static InventoryBatch CreateBatch(long id, string number, int qty, DateTime? expiryDate)
    {
        var batch = new InventoryBatch(1, number, qty, 10000m, DateTime.UtcNow.AddDays(-10), expiryDate);
        typeof(InventoryBatch).GetProperty("Id")!.SetValue(batch, id);
        return batch;
    }

    [Fact]
    public void Allocate_SelectsEarliestUnexpiredBatchFirst_AndSkipsExpiredAndQuarantined()
    {
        // Arrange
        var today = new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc);
        var expired = CreateBatch(1, "LOT-EXP", 10, today.AddDays(-1));
        var quarantined = CreateBatch(2, "LOT-QUAR", 10, today.AddDays(2));
        quarantined.Quarantine();
        var later = CreateBatch(3, "LOT-LATER", 10, today.AddDays(30));
        var sooner = CreateBatch(4, "LOT-SOONER", 4, today.AddDays(5));

        // Act
        var result = FefoBatchAllocator.Allocate(new[] { expired, quarantined, later, sooner }, 7, today);

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal("LOT-SOONER", result[0].Batch.BatchNumber);
        Assert.Equal(4, result[0].Quantity);
        Assert.Equal("LOT-LATER", result[1].Batch.BatchNumber);
        Assert.Equal(3, result[1].Quantity);
    }

    [Fact]
    public void Allocate_WhenUnexpiredStockInsufficient_ThrowsBusinessRuleException()
    {
        // Arrange
        var today = new DateTime(2026, 12, 21, 0, 0, 0, DateTimeKind.Utc);
        var expired = CreateBatch(1, "LOT-EXP", 50, today.AddDays(-2));
        var valid = CreateBatch(2, "LOT-OK", 3, today.AddDays(10));

        // Act & Assert
        Assert.Throws<BusinessRuleException>(() =>
            FefoBatchAllocator.Allocate(new[] { expired, valid }, 5, today));
    }
}
