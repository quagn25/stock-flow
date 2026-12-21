using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using Xunit;

namespace StockFlow.UnitTests.Domain.Entities;

public class InventoryTests
{
    [Fact]
    public void Constructor_InitializesCorrectly()
    {
        var inventory = new Inventory(1);
        Assert.Equal(1, inventory.ProductId);
        Assert.Equal(0, inventory.Quantity);
        Assert.Equal(5, inventory.MinimumStock);
    }

    [Fact]
    public void AddStock_ValidQuantity_IncreasesQuantity()
    {
        var inventory = new Inventory(1);
        inventory.AddStock(10);
        Assert.Equal(10, inventory.Quantity);
    }

    [Fact]
    public void AddStock_NegativeQuantity_ThrowsException()
    {
        var inventory = new Inventory(1);
        Assert.Throws<ArgumentException>(() => inventory.AddStock(-5));
    }

    [Fact]
    public void RemoveStock_ValidQuantity_DecreasesQuantity()
    {
        var inventory = new Inventory(1);
        inventory.AddStock(10);
        inventory.RemoveStock(5);
        Assert.Equal(5, inventory.Quantity);
    }

    [Fact]
    public void RemoveStock_NegativeQuantity_ThrowsException()
    {
        var inventory = new Inventory(1);
        Assert.Throws<ArgumentException>(() => inventory.RemoveStock(-5));
    }

    [Fact]
    public void RemoveStock_InsufficientStock_ThrowsException()
    {
        var inventory = new Inventory(1);
        inventory.AddStock(5);
        Assert.Throws<BusinessRuleException>(() => inventory.RemoveStock(10));
    }

    [Fact]
    public void UpdateMinimumStock_ValidQuantity_UpdatesValue()
    {
        var inventory = new Inventory(1);
        inventory.UpdateMinimumStock(10);
        Assert.Equal(10, inventory.MinimumStock);
    }

    [Fact]
    public void UpdateMinimumStock_NegativeQuantity_ThrowsException()
    {
        var inventory = new Inventory(1);
        Assert.Throws<ArgumentException>(() => inventory.UpdateMinimumStock(-5));
    }

    [Fact]
    public void ReserveAndCommitReservation_UpdatesQuantityAndReservedCorrectly()
    {
        var inventory = new Inventory(1);
        inventory.AddStock(10);
        inventory.ReserveStock(4);

        Assert.Equal(10, inventory.Quantity);
        Assert.Equal(4, inventory.ReservedQuantity);
        Assert.Equal(6, inventory.AvailableQuantity);

        Assert.Throws<BusinessRuleException>(() => inventory.ReserveStock(7));

        inventory.CommitReservation(4);
        Assert.Equal(6, inventory.Quantity);
        Assert.Equal(0, inventory.ReservedQuantity);
        Assert.Equal(6, inventory.AvailableQuantity);
    }

    [Fact]
    public void ReleaseReservation_RestoresAvailableQuantity()
    {
        var inventory = new Inventory(1);
        inventory.AddStock(10);
        inventory.ReserveStock(5);
        inventory.ReleaseReservation(3);

        Assert.Equal(10, inventory.Quantity);
        Assert.Equal(2, inventory.ReservedQuantity);
        Assert.Equal(8, inventory.AvailableQuantity);
    }

    [Fact]
    public void UpdateMaximumStock_LessThanMinimumStock_ThrowsBusinessRuleException()
    {
        var inventory = new Inventory(1, minimumStock: 10);
        Assert.Throws<BusinessRuleException>(() => inventory.UpdateMaximumStock(5));
        inventory.UpdateMaximumStock(50);
        Assert.Equal(50, inventory.MaximumStock);
    }
}
