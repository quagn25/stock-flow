using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using System;
using System.Threading.Tasks;
using Xunit;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Application.Features.Inventory;

[Trait("Feature", "Inventory")]
public class InventoryServiceTests
{
    private readonly Mock<IInventoryRepository> _inventoryRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly InventoryService _inventoryService;

    public InventoryServiceTests()
    {
        _inventoryRepoMock = new Mock<IInventoryRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();

        _inventoryService = new InventoryService(
            _inventoryRepoMock.Object,
            _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task AdjustInventoryAsync_ValidRequest_AddsStockAndTransaction()
    {
        var inventory = new DomainInventory(1);
        _inventoryRepoMock.Setup(r => r.GetByProductIdWithLockAsync(1, default)).ReturnsAsync(inventory);
        
        var request = new AdjustInventoryRequest { ProductId = 1, QuantityChange = 10, Note = "Test adjust" };
        var userId = Guid.NewGuid();

        await _inventoryService.AdjustInventoryAsync(userId, request, default);

        Assert.Equal(10, inventory.Quantity);
        _inventoryRepoMock.Verify(r => r.AddTransactionAsync(It.Is<InventoryTransaction>(t => 
            t.QuantityChange == 10 && t.Type == TransactionType.AdjustmentIn), default), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ManualIssueAsync_InsufficientStock_ThrowsException()
    {
        var inventory = new DomainInventory(1);
        inventory.AddStock(5);
        _inventoryRepoMock.Setup(r => r.GetByProductIdWithLockAsync(1, default)).ReturnsAsync(inventory);
        
        var request = new ManualIssueRequest { ProductId = 1, Quantity = 10, Note = "Test issue" };
        var userId = Guid.NewGuid();

        await Assert.ThrowsAsync<BusinessRuleException>(() => _inventoryService.ManualIssueAsync(userId, request, default));
    }

    [Fact]
    public async Task StocktakeAsync_CountIsLess_CreatesAdjustmentOut()
    {
        var inventory = new DomainInventory(1);
        inventory.AddStock(20);
        _inventoryRepoMock.Setup(r => r.GetByProductIdWithLockAsync(1, default)).ReturnsAsync(inventory);
        
        var request = new StocktakeRequest { ProductId = 1, CountedQuantity = 15, Note = "Count is less" };
        var userId = Guid.NewGuid();

        await _inventoryService.StocktakeAsync(userId, request, default);

        Assert.Equal(15, inventory.Quantity);
        _inventoryRepoMock.Verify(r => r.AddTransactionAsync(It.Is<InventoryTransaction>(t => 
            t.QuantityChange == -5 && t.Type == TransactionType.AdjustmentOut), default), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }
}
