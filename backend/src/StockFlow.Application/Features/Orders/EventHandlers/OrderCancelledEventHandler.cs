using MediatR;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Orders.EventHandlers;

public class OrderCancelledEventHandler : INotificationHandler<OrderCancelledEvent>
{
    private readonly IRepository<DomainInventory, int> _inventoryRepository;
    private readonly IRepository<InventoryTransaction, long> _inventoryTransactionRepository;
    private readonly IRepository<InventoryBatch, long>? _batchRepository;

    public OrderCancelledEventHandler(
        IRepository<DomainInventory, int> inventoryRepository,
        IRepository<InventoryTransaction, long> inventoryTransactionRepository,
        IRepository<InventoryBatch, long>? batchRepository = null)
    {
        _inventoryRepository = inventoryRepository;
        _inventoryTransactionRepository = inventoryTransactionRepository;
        _batchRepository = batchRepository;
    }

    public async Task Handle(OrderCancelledEvent notification, CancellationToken cancellationToken)
    {
        var order = notification.Order;
        var currentUserId = notification.CurrentUserId;

        var cancelProductIds = order.OrderItems.Select(x => x.ProductId).Distinct().ToList();
        var cancelInventories = await _inventoryRepository.GetListAsync(i => cancelProductIds.Contains(i.ProductId));
        var cancelInventoryMap = cancelInventories.ToDictionary(i => i.ProductId);
        
        var cancelGroupedItems = order.OrderItems
            .GroupBy(x => x.ProductId)
            .Select(g => new { ProductId = g.Key, TotalQuantity = g.Sum(x => x.Quantity) })
            .OrderBy(x => x.ProductId);

        foreach (var item in cancelGroupedItems)
        {
            if (!cancelInventoryMap.TryGetValue(item.ProductId, out var inventory))
            {
                inventory = new DomainInventory(item.ProductId);
                await _inventoryRepository.AddAsync(inventory, cancellationToken);
                cancelInventoryMap[item.ProductId] = inventory;
            }

            var wasDeducted = await _inventoryTransactionRepository.AnyAsync(
                t => t.OrderId == order.Id && t.ProductId == item.ProductId && t.Type == TransactionType.Sale,
                cancellationToken);

            if (!wasDeducted)
            {
                // Đơn bị hủy ở trạng thái Pending: chỉ giải phóng tồn giữ chỗ, không cộng thêm Quantity
                if (inventory.ReservedQuantity > 0)
                {
                    inventory.ReleaseReservation(Math.Min(inventory.ReservedQuantity, item.TotalQuantity));
                }
                continue;
            }

            var alreadyRestocked = await _inventoryTransactionRepository.AnyAsync(
                t => t.OrderId == order.Id && t.ProductId == item.ProductId && t.Type == TransactionType.OrderCancellationRestock,
                cancellationToken);
            if (alreadyRestocked)
                continue;

            var runningQty = inventory.Quantity;
            inventory.AddStock(item.TotalQuantity);

            if (_batchRepository != null)
            {
                var saleTxs = await _inventoryTransactionRepository.GetListAsync(
                    t => t.OrderId == order.Id && t.ProductId == item.ProductId && t.Type == TransactionType.Sale && t.InventoryBatchId != null,
                    cancellationToken);

                if (saleTxs.Count > 0)
                {
                    foreach (var saleTx in saleTxs)
                    {
                        var restoreQty = Math.Abs(saleTx.QuantityChange);
                        var batch = await _batchRepository.GetByIdAsync(saleTx.InventoryBatchId!.Value, cancellationToken);
                        if (batch != null && (batch.Status == BatchStatus.Active || batch.Status == BatchStatus.Depleted))
                        {
                            batch.AddQuantity(restoreQty);
                            _batchRepository.Update(batch);
                        }

                        runningQty += restoreQty;
                        var batchRestockTx = new InventoryTransaction(
                            productId: item.ProductId,
                            type: TransactionType.OrderCancellationRestock,
                            quantityChange: restoreQty,
                            quantityAfter: runningQty,
                            createdByUserId: currentUserId,
                            orderId: order.Id,
                            note: $"Hoàn tồn do hủy đơn {order.OrderCode}",
                            inventoryBatchId: saleTx.InventoryBatchId
                        );
                        await _inventoryTransactionRepository.AddAsync(batchRestockTx, cancellationToken);
                    }
                    continue;
                }
            }

            var transaction = new InventoryTransaction(
                productId: item.ProductId,
                type: TransactionType.OrderCancellationRestock,
                quantityChange: item.TotalQuantity,
                quantityAfter: inventory.Quantity,
                createdByUserId: currentUserId,
                orderId: order.Id,
                note: $"Hoàn tồn do hủy đơn {order.OrderCode}"
            );
            await _inventoryTransactionRepository.AddAsync(transaction, cancellationToken);
        }
    }
}
