using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using Xunit;
using System;

namespace StockFlow.UnitTests.Domain.Entities;

public class InventoryTransactionTests
{
    [Fact]
    public void Constructor_ValidInputs_InitializesCorrectly()
    {
        var userId = Guid.NewGuid();
        var transaction = new InventoryTransaction(
            productId: 1,
            type: TransactionType.Sale,
            quantityChange: -5,
            quantityAfter: 15,
            createdByUserId: userId,
            note: "Test note"
        );

        Assert.Equal(1, transaction.ProductId);
        Assert.Equal(TransactionType.Sale, transaction.Type);
        Assert.Equal(-5, transaction.QuantityChange);
        Assert.Equal(15, transaction.QuantityAfter);
        Assert.Equal(userId, transaction.CreatedByUserId);
        Assert.Equal("Test note", transaction.Note);
    }

    [Fact]
    public void Constructor_InvalidQuantityChange_ThrowsException()
    {
        Assert.Throws<ArgumentException>(() => new InventoryTransaction(
            productId: 1,
            type: TransactionType.Sale,
            quantityChange: 0,
            quantityAfter: 15,
            createdByUserId: Guid.NewGuid()
        ));
    }

    [Fact]
    public void Constructor_NegativeQuantityAfter_ThrowsException()
    {
        Assert.Throws<ArgumentException>(() => new InventoryTransaction(
            productId: 1,
            type: TransactionType.Sale,
            quantityChange: -5,
            quantityAfter: -1,
            createdByUserId: Guid.NewGuid()
        ));
    }
}
