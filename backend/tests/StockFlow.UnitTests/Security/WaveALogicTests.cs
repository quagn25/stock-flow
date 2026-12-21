using System.Linq.Expressions;
using MediatR;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Application.Features.Orders.EventHandlers;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Application.Features.PurchaseOrders.Repositories;
using StockFlow.Application.Features.PurchaseOrders.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using Xunit;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Security;

public class WaveALogicTests
{
    [Fact]
    public void Inventory_CommitReservation_ThrowsWhenReservedQuantityIsInsufficient()
    {
        var inventory = new DomainInventory(productId: 1);
        inventory.AddStock(10);
        inventory.ReserveStock(2);

        Assert.Throws<BusinessRuleException>(() => inventory.CommitReservation(5));
        Assert.Equal(10, inventory.Quantity);
        Assert.Equal(2, inventory.ReservedQuantity);
    }

    [Fact]
    public async Task OrderConfirmedEventHandler_PosSale_DoesNotConsumeOnlineReservedStock()
    {
        var inventory = new DomainInventory(productId: 1);
        inventory.AddStock(10);
        inventory.ReserveStock(5); // Online order holds 5, available = 5

        var posOrder = new Order("POS-001", 1, "Walk-in", "0900000000", "Store");
        posOrder.AddItem(productId: 1, quantity: 5, unitPrice: 10000, unitCost: 6000);

        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        invRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var txRepo = new Mock<IRepository<InventoryTransaction, long>>();
        txRepo.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<InventoryTransaction, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var handler = new OrderConfirmedEventHandler(invRepo.Object, txRepo.Object);

        await handler.Handle(new OrderConfirmedEvent(posOrder, Guid.NewGuid(), isFromReservation: false), CancellationToken.None);

        Assert.Equal(5, inventory.Quantity);
        Assert.Equal(5, inventory.ReservedQuantity);
        Assert.Equal(0, inventory.AvailableQuantity);
    }

    [Fact]
    public async Task OrderConfirmedAndCancelled_MultiBatchFefo_RecordsAndRestoresEachBatch()
    {
        var inventory = new DomainInventory(productId: 1);
        inventory.AddStock(10);

        var batch1 = new InventoryBatch(1, "B-EARLY", 4, 5000, DateTime.UtcNow.AddDays(-5), DateTime.UtcNow.AddDays(5));
        typeof(InventoryBatch).GetProperty("Id")!.SetValue(batch1, 101L);
        var batch2 = new InventoryBatch(1, "B-LATE", 6, 5000, DateTime.UtcNow.AddDays(-5), DateTime.UtcNow.AddDays(20));
        typeof(InventoryBatch).GetProperty("Id")!.SetValue(batch2, 102L);
        var batches = new List<InventoryBatch> { batch1, batch2 };

        var recordedTxs = new List<InventoryTransaction>();

        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        invRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var txRepo = new Mock<IRepository<InventoryTransaction, long>>();
        txRepo.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<InventoryTransaction, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Expression<Func<InventoryTransaction, bool>> pred, CancellationToken _) =>
                recordedTxs.AsQueryable().Any(pred));
        txRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<InventoryTransaction, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Expression<Func<InventoryTransaction, bool>> pred, CancellationToken _) =>
                recordedTxs.AsQueryable().Where(pred).ToList());
        txRepo.Setup(r => r.AddAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()))
            .Callback<InventoryTransaction, CancellationToken>((tx, _) => recordedTxs.Add(tx))
            .Returns(Task.CompletedTask);

        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();
        batchRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<InventoryBatch, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((Expression<Func<InventoryBatch, bool>> pred, CancellationToken _) =>
                batches.AsQueryable().Where(pred).ToList());
        batchRepo.Setup(r => r.GetByIdAsync(It.IsAny<long>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((long id, CancellationToken _) => batches.FirstOrDefault(b => b.Id == id));

        var order = new Order("ORD-FEFO-1", 1, "A", "0900000000", "Addr");
        typeof(Order).GetProperty("Id")!.SetValue(order, 55L);
        order.AddItem(1, 6, 10000, 5000);

        var confirmHandler = new OrderConfirmedEventHandler(invRepo.Object, txRepo.Object, null, batchRepo.Object);
        await confirmHandler.Handle(new OrderConfirmedEvent(order, Guid.NewGuid(), isFromReservation: false), CancellationToken.None);

        Assert.Equal(0, batch1.Quantity);
        Assert.Equal(4, batch2.Quantity);
        Assert.Equal(4, inventory.Quantity);
        Assert.Equal(2, recordedTxs.Count(t => t.Type == TransactionType.Sale));

        var cancelHandler = new OrderCancelledEventHandler(invRepo.Object, txRepo.Object, batchRepo.Object);
        await cancelHandler.Handle(new OrderCancelledEvent(order, Guid.NewGuid()), CancellationToken.None);

        Assert.Equal(4, batch1.Quantity);
        Assert.Equal(BatchStatus.Active, batch1.Status);
        Assert.Equal(6, batch2.Quantity);
        Assert.Equal(10, inventory.Quantity);
    }

    [Fact]
    public async Task InventoryService_AdjustInventory_ZeroQuantity_ThrowsBusinessRuleException()
    {
        var inventory = new DomainInventory(1);
        inventory.AddStock(5);

        var invRepo = new Mock<IInventoryRepository>();
        invRepo.Setup(r => r.GetByProductIdWithLockAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(inventory);

        var service = new InventoryService(invRepo.Object, Mock.Of<IUnitOfWork>());

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            service.AdjustInventoryAsync(Guid.NewGuid(), new AdjustInventoryRequest
            {
                ProductId = 1,
                QuantityChange = 0,
                Note = "noop"
            }));

        invRepo.Verify(r => r.AddTransactionAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task InventoryService_ManualIssue_PublishesLowStockAlertBeforeSaveChanges()
    {
        var callOrder = new List<string>();
        var inventory = new DomainInventory(1, minimumStock: 5);
        inventory.AddStock(6);

        var invRepo = new Mock<IInventoryRepository>();
        invRepo.Setup(r => r.GetByProductIdWithLockAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(inventory);

        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() => callOrder.Add("save"))
            .ReturnsAsync(1);

        var mediator = new Mock<IMediator>();
        mediator.Setup(m => m.Publish(It.IsAny<StockFlow.Application.Features.Inventory.Events.LowStockAlertEvent>(), It.IsAny<CancellationToken>()))
            .Callback(() => callOrder.Add("publish"))
            .Returns(Task.CompletedTask);

        var service = new InventoryService(invRepo.Object, uow.Object, mediator.Object);

        await service.ManualIssueAsync(Guid.NewGuid(), new ManualIssueRequest
        {
            ProductId = 1,
            Quantity = 2,
            Note = "Damaged"
        });

        Assert.Equal(new[] { "publish", "save" }, callOrder);
    }

    [Fact]
    public async Task InventoryBatchService_CreateBatch_IncrementsInventoryQuantity()
    {
        var inventory = new DomainInventory(1);
        inventory.AddStock(3);

        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();
        batchRepo.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<InventoryBatch, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((InventoryBatch?)null);

        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        invRepo.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(inventory);

        var uow = new Mock<IUnitOfWork>();
        var service = new InventoryBatchService(batchRepo.Object, uow.Object, invRepo.Object);

        await service.CreateBatchAsync(new CreateInventoryBatchRequest
        {
            ProductId = 1,
            BatchNumber = "LOT-NEW",
            Quantity = 7,
            UnitCost = 10000
        });

        Assert.Equal(10, inventory.Quantity);
    }

    [Fact]
    public async Task InventoryBatchService_QuarantineBatch_RejectsWhenAggregateReservedWouldBeViolated()
    {
        var batch = new InventoryBatch(1, "LOT-1", 10, 5000);
        typeof(InventoryBatch).GetProperty("Id")!.SetValue(batch, 1L);

        var inventory = new DomainInventory(1);
        inventory.AddStock(10);
        inventory.ReserveStock(5);

        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();
        batchRepo.Setup(r => r.GetByIdAsync(1L, It.IsAny<CancellationToken>()))
            .ReturnsAsync(batch);

        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        invRepo.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(inventory);

        var service = new InventoryBatchService(batchRepo.Object, Mock.Of<IUnitOfWork>(), invRepo.Object);

        await Assert.ThrowsAsync<BusinessRuleException>(() => service.QuarantineBatchAsync(1L));
        Assert.Equal(BatchStatus.Active, batch.Status);
    }

    [Fact]
    public async Task ProductService_UpdateProduct_PreservesOptionalMetadataWhenNull()
    {
        var product = new Product("SKU-1", "Old Name", 20000, 10000, 1, "Desc", "https://cdn/a.jpg", "Hộp", "8930001");
        typeof(Product).GetProperty("Id")!.SetValue(product, 1);

        var category = new Category("Cat");
        typeof(Category).GetProperty("Id")!.SetValue(category, 1);

        var prodRepo = new Mock<IProductRepository>();
        prodRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(product);

        var catRepo = new Mock<IRepository<Category, int>>();
        catRepo.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>())).ReturnsAsync(category);

        var service = new ProductService(prodRepo.Object, catRepo.Object, Mock.Of<IUnitOfWork>());

        var result = await service.UpdateProductAsync(1, new UpdateProductRequest
        {
            Name = "New Name",
            SellingPrice = 25000,
            CostPrice = 12000,
            CategoryId = 1,
            Description = "Desc",
            ImageUrl = null,
            Unit = null,
            Barcode = null
        });

        Assert.True(result.IsSuccess);
        Assert.Equal("https://cdn/a.jpg", product.ImageUrl);
        Assert.Equal("Hộp", product.Unit);
        Assert.Equal("8930001", product.Barcode);
    }

    [Fact]
    public async Task PurchaseOrderService_ReceiveAsync_CreatesInventoryBatchForFefo()
    {
        var po = new PurchaseOrder("PO-TEST-01", 1, Guid.NewGuid());
        typeof(PurchaseOrder).GetProperty("Id")!.SetValue(po, 10L);
        po.ReplaceItems(new List<PurchaseOrderItem>
        {
            new(10L, productId: 1, quantity: 12, unitCost: 8000)
        });
        po.Confirm();

        var poRepo = new Mock<IPurchaseOrderRepository>();
        poRepo.Setup(r => r.GetPurchaseOrderWithDetailsAsync(10L, It.IsAny<CancellationToken>()))
            .ReturnsAsync(po);

        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        invRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<DomainInventory>());

        var prodRepo = new Mock<IRepository<Product, int>>();
        prodRepo.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Product> { new("SKU-1", "Sp 1", 15000, 7000, 1) });

        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();
        batchRepo.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<InventoryBatch, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((InventoryBatch?)null);

        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task<bool>> op, CancellationToken ct) => op(ct));

        var service = new PurchaseOrderService(
            poRepo.Object,
            Mock.Of<IRepository<Supplier, int>>(),
            prodRepo.Object,
            invRepo.Object,
            Mock.Of<IRepository<InventoryTransaction, long>>(),
            uow.Object,
            null,
            batchRepo.Object);

        var result = await service.ReceiveAsync(10L, Guid.NewGuid());

        Assert.True(result.IsSuccess);
        batchRepo.Verify(r => r.AddAsync(
            It.Is<InventoryBatch>(b => b.ProductId == 1 && b.Quantity == 12 && b.UnitCost == 8000),
            It.IsAny<CancellationToken>()), Times.Once);
    }
}
