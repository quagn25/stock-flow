using MediatR;

using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory.Events;
using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;

using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Orders.EventHandlers;

public class OrderConfirmedEventHandler : INotificationHandler<OrderConfirmedEvent>
{
    private readonly IRepository<DomainInventory, int> _inventoryRepository;
    private readonly IRepository<InventoryTransaction, long> _inventoryTransactionRepository;
    private readonly IMediator? _mediator;
    private readonly IRepository<InventoryBatch, long>? _batchRepository;

    public OrderConfirmedEventHandler(
        IRepository<DomainInventory, int> inventoryRepository,
        IRepository<InventoryTransaction, long> inventoryTransactionRepository,
        IMediator? mediator = null,
        IRepository<InventoryBatch, long>? batchRepository = null)
    {
        _inventoryRepository = inventoryRepository;
        _inventoryTransactionRepository = inventoryTransactionRepository;
        _mediator = mediator;
        _batchRepository = batchRepository;
    }

    public async Task Handle(OrderConfirmedEvent notification, CancellationToken cancellationToken)
    {
        var order = notification.Order;
        var currentUserId = notification.CurrentUserId;

        var productIds = order.OrderItems.Select(x => x.ProductId).Distinct().ToList();
        var inventories = await _inventoryRepository.GetListAsync(i => productIds.Contains(i.ProductId));
        var inventoryMap = inventories.ToDictionary(i => i.ProductId);

        // Sắp xếp theo ProductId tăng dần để tránh deadlock khi khóa nhiều dòng tồn kho
        var groupedItems = order.OrderItems
            .GroupBy(x => x.ProductId)
            .Select(g => new { ProductId = g.Key, TotalQuantity = g.Sum(x => x.Quantity) })
            .OrderBy(x => x.ProductId);

        foreach (var item in groupedItems)
        {
            // Idempotency guard: tránh trừ kho 2 lần nếu event được dispatch lại cho cùng đơn hàng
            var alreadyDeducted = await _inventoryTransactionRepository.AnyAsync(
                t => t.OrderId == order.Id && t.ProductId == item.ProductId && t.Type == TransactionType.Sale,
                cancellationToken);
            if (alreadyDeducted)
                continue;

            if (!inventoryMap.TryGetValue(item.ProductId, out var inventory))
                throw new BusinessRuleException($"Sản phẩm có ID {item.ProductId} không có sẵn trong kho.");

            var productName = inventory.Product?.Name
                ?? order.OrderItems.FirstOrDefault(x => x.ProductId == item.ProductId)?.Product?.Name
                ?? $"Sản phẩm #{item.ProductId}";

            if (notification.IsFromReservation && inventory.ReservedQuantity >= item.TotalQuantity)
            {
                inventory.CommitReservation(item.TotalQuantity);
            }
            else
            {
                if (inventory.Quantity < item.TotalQuantity)
                    throw new BusinessRuleException($"Sản phẩm {productName} không đủ số lượng trong kho.");

                inventory.RemoveStock(item.TotalQuantity);
            }

            var quantityBeforeDeduction = inventory.Quantity + item.TotalQuantity;
            var batchAllocations = new List<BatchAllocation>();
            if (_batchRepository != null)
            {
                var productBatches = await _batchRepository.GetListAsync(b => b.ProductId == item.ProductId, cancellationToken);
                if (productBatches.Count > 0)
                {
                    batchAllocations = FefoBatchAllocator.Allocate(productBatches, item.TotalQuantity, DateTime.UtcNow).ToList();
                    foreach (var alloc in batchAllocations)
                    {
                        alloc.Batch.DeductQuantity(alloc.Quantity);
                        _batchRepository.Update(alloc.Batch);
                    }
                }
            }

            if (batchAllocations.Count > 0)
            {
                var runningQty = quantityBeforeDeduction;
                foreach (var alloc in batchAllocations)
                {
                    runningQty -= alloc.Quantity;
                    var batchTx = new InventoryTransaction(
                        productId: item.ProductId,
                        type: TransactionType.Sale,
                        quantityChange: -alloc.Quantity,
                        quantityAfter: runningQty,
                        createdByUserId: currentUserId,
                        orderId: order.Id,
                        note: $"Xuất kho bán hàng cho đơn {order.OrderCode} (Lô {alloc.Batch.BatchNumber})",
                        inventoryBatchId: alloc.Batch.Id
                    );
                    await _inventoryTransactionRepository.AddAsync(batchTx, cancellationToken);
                }
            }
            else
            {
                var transaction = new InventoryTransaction(
                    productId: item.ProductId,
                    type: TransactionType.Sale,
                    quantityChange: -item.TotalQuantity,
                    quantityAfter: inventory.Quantity,
                    createdByUserId: currentUserId,
                    orderId: order.Id,
                    note: $"Xuất kho bán hàng cho đơn {order.OrderCode}"
                );
                await _inventoryTransactionRepository.AddAsync(transaction, cancellationToken);
            }

            if (inventory.Quantity <= inventory.MinimumStock && _mediator != null)
            {
                await _mediator.Publish(new LowStockAlertEvent(
                    item.ProductId,
                    productName,
                    inventory.Quantity,
                    inventory.MinimumStock), cancellationToken);
            }
        }
    }
}
