using System.Linq.Expressions;
using MediatR;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory.Events;
using StockFlow.Application.Features.Orders.EventHandlers;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Application.Features.Orders;

public class OrderConfirmedEventHandlerTests
{
    private readonly Mock<IRepository<DomainInventory, int>> _inventoryRepoMock = new();
    private readonly Mock<IRepository<InventoryTransaction, long>> _transactionRepoMock = new();
    private readonly Mock<IMediator> _mediatorMock = new();
    private readonly OrderConfirmedEventHandler _handler;

    public OrderConfirmedEventHandlerTests()
    {
        _handler = new OrderConfirmedEventHandler(
            _inventoryRepoMock.Object,
            _transactionRepoMock.Object,
            _mediatorMock.Object);
    }

    private static Order CreateOrder(long id, params (int productId, int qty)[] items)
    {
        var order = new Order("ORD-TEST-001", 1, "Khách", "0900000000", "Tại quầy");
        typeof(Order).GetProperty("Id")!.SetValue(order, id);
        foreach (var (productId, qty) in items)
        {
            order.AddItem(productId, qty, 10000m);
        }
        return order;
    }

    [Fact]
    public async Task Handle_WhenAlreadyDeducted_SkipsDuplicateDeduction()
    {
        // Arrange
        var order = CreateOrder(10, (1, 2));
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);

        _inventoryRepoMock
            .Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        _transactionRepoMock
            .Setup(r => r.AnyAsync(It.IsAny<Expression<Func<InventoryTransaction, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // Act
        await _handler.Handle(new OrderConfirmedEvent(order, Guid.NewGuid()), CancellationToken.None);

        // Assert
        Assert.Equal(10, inventory.Quantity);
        _transactionRepoMock.Verify(r => r.AddAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_ProcessesProductsSortedByProductIdAscending_AndPublishesLowStockAlert()
    {
        // Arrange
        var order = CreateOrder(20, (5, 3), (2, 8)); // Unsorted order items: 5 then 2
        var inv2 = new DomainInventory(2, 5);
        inv2.AddStock(10); // After -8 -> 2 (<= min 5)
        var inv5 = new DomainInventory(5, 5);
        inv5.AddStock(20); // After -3 -> 17 (> min 5)

        _inventoryRepoMock
            .Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<DomainInventory> { inv5, inv2 });

        _transactionRepoMock
            .Setup(r => r.AnyAsync(It.IsAny<Expression<Func<InventoryTransaction, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var recordedProductIds = new List<int>();
        _transactionRepoMock
            .Setup(r => r.AddAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()))
            .Callback<InventoryTransaction, CancellationToken>((t, _) => recordedProductIds.Add(t.ProductId))
            .Returns(Task.CompletedTask);

        // Act
        await _handler.Handle(new OrderConfirmedEvent(order, Guid.NewGuid()), CancellationToken.None);

        // Assert
        Assert.Equal(new[] { 2, 5 }, recordedProductIds);
        Assert.Equal(2, inv2.Quantity);
        Assert.Equal(17, inv5.Quantity);
        _mediatorMock.Verify(m => m.Publish(It.Is<LowStockAlertEvent>(e => e.ProductId == 2 && e.CurrentQuantity == 2), It.IsAny<CancellationToken>()), Times.Once);
    }
}
