using Moq;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Application.Features.PurchaseOrders.Repositories;
using StockFlow.Application.Features.PurchaseOrders.Services;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Domain.Entities;
using Xunit;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Application.Features.PurchaseOrders.Services;

public class PurchaseOrderServiceTests
{
    private readonly Mock<IPurchaseOrderRepository> _mockPoRepo;
    private readonly Mock<IRepository<Supplier, int>> _mockSupplierRepo;
    private readonly Mock<IRepository<Product, int>> _mockProductRepo;
    private readonly Mock<IRepository<DomainInventory, int>> _mockInventoryRepo;
    private readonly Mock<IRepository<InventoryTransaction, long>> _mockInventoryTransactionRepo;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly PurchaseOrderService _service;

    public PurchaseOrderServiceTests()
    {
        _mockPoRepo = new Mock<IPurchaseOrderRepository>();
        _mockSupplierRepo = new Mock<IRepository<Supplier, int>>();
        _mockProductRepo = new Mock<IRepository<Product, int>>();
        _mockInventoryRepo = new Mock<IRepository<DomainInventory, int>>();
        _mockInventoryTransactionRepo = new Mock<IRepository<InventoryTransaction, long>>();

        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _mockUnitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((action, ct) => action(ct));

        _service = new PurchaseOrderService(
            _mockPoRepo.Object,
            _mockSupplierRepo.Object,
            _mockProductRepo.Object,
            _mockInventoryRepo.Object,
            _mockInventoryTransactionRepo.Object,
            _mockUnitOfWork.Object);
    }

    [Fact]
    public async Task CreateDraftAsync_WithInactiveSupplier_ReturnsValidationError()
    {
        // Arrange
        var request = new CreatePurchaseOrderDraftRequest
        {
            SupplierId = 1,
            Items = new List<PurchaseOrderItemRequest> { new() { ProductId = 1, Quantity = 10, UnitCost = 100 } }
        };

        var supplier = new Supplier("SUP01", "Sup A", "Contact", "123", null, null);
        supplier.Deactivate();
        
        _mockSupplierRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(supplier);

        // Act
        var result = await _service.CreateDraftAsync(request, Guid.NewGuid());

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Supplier.Inactive", result.Error.Code);
    }

    [Fact]
    public async Task ConfirmAsync_WhenStatusIsDraft_ChangesStatusToOrderedAndSaves()
    {
        // Arrange
        var po = new PurchaseOrder("PO01", 1, Guid.NewGuid(), null);
        po.ReplaceItems(new List<PurchaseOrderItem> { new PurchaseOrderItem(1, 1, 10, 100) });
        _mockPoRepo.Setup(r => r.GetPurchaseOrderWithDetailsAsync(1, default)).ReturnsAsync(po);

        // Act
        var result = await _service.ConfirmAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(StockFlow.Domain.Enums.PurchaseOrderStatus.Ordered, po.Status);
        _mockPoRepo.Verify(r => r.Update(po), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReceiveAsync_WhenStatusIsOrdered_UpdatesInventoryAndChangesStatus()
    {
        // Arrange
        var po = new PurchaseOrder("PO01", 1, Guid.NewGuid(), null);
        var item = new PurchaseOrderItem(1, 1, 10, 100);
        po.ReplaceItems(new List<PurchaseOrderItem> { item });
        po.Confirm(); // Change to Ordered

        var inventory = new DomainInventory(1);
        inventory.AddStock(5); // initially 5

        _mockPoRepo.Setup(r => r.GetPurchaseOrderWithDetailsAsync(1, default)).ReturnsAsync(po);
        _mockInventoryRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        // Act
        var result = await _service.ReceiveAsync(1, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(StockFlow.Domain.Enums.PurchaseOrderStatus.Received, po.Status);
        Assert.Equal(15, inventory.Quantity);

        _mockPoRepo.Verify(r => r.Update(po), Times.Once);
        _mockInventoryTransactionRepo.Verify(r => r.AddAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateDraftAsync_WhenValid_ReturnsSuccessAndUsesGetListAsync()
    {
        // Arrange
        var request = new CreatePurchaseOrderDraftRequest
        {
            SupplierId = 1,
            Items = new List<PurchaseOrderItemRequest>
            {
                new() { ProductId = 10, Quantity = 5, UnitCost = 50000m }
            }
        };

        var supplier = new Supplier("SUP01", "Supplier 1", "Contact", "0901234567", null, null);
        var product = new Product("SKU-10", "Product 10", 60000m, 40000m, 1);
        typeof(BaseEntity<int>).GetProperty("Id")!.SetValue(product, 10);

        _mockSupplierRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(supplier);
        _mockProductRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Product, bool>>>(), default))
            .ReturnsAsync(new List<Product> { product });

        // Act
        var result = await _service.CreateDraftAsync(request, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(1, result.Value.SupplierId);
        Assert.Single(result.Value.Items);
        Assert.Equal("SKU-10", result.Value.Items.First().SKU);
        _mockPoRepo.Verify(r => r.AddAsync(It.IsAny<PurchaseOrder>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReceiveAsync_UpdatesProductCostPriceUsingWeightedAverageCost()
    {
        // Arrange
        var product = new Product("SKU-WAC", "Sữa", 30000m, 10000m, 1); // old cost = 10,000
        typeof(BaseEntity<int>).GetProperty("Id")!.SetValue(product, 1);

        var inventory = new DomainInventory(1);
        inventory.AddStock(10); // old qty = 10 -> old value = 100,000

        var po = new PurchaseOrder("PO-WAC", 1, Guid.NewGuid(), null);
        var item = new PurchaseOrderItem(1, 1, 10, 20000m); // recv qty = 10, cost = 20,000 -> recv value = 200,000
        po.ReplaceItems(new List<PurchaseOrderItem> { item });
        po.Confirm();

        _mockPoRepo.Setup(r => r.GetPurchaseOrderWithDetailsAsync(1, default)).ReturnsAsync(po);
        _mockInventoryRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync(new List<DomainInventory> { inventory });
        _mockProductRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Product, bool>>>(), default))
            .ReturnsAsync(new List<Product> { product });

        // Act
        var result = await _service.ReceiveAsync(1, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(20, inventory.Quantity);
        // WAC = (10 * 10,000 + 10 * 20,000) / 20 = 15,000
        Assert.Equal(15000m, product.CostPrice);
    }
}
