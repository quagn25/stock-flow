using MediatR;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory.Events;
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

    public OrderConfirmedEventHandler(
        IRepository<DomainInventory, int> inventoryRepository,
        IRepository<InventoryTransaction, long> inventoryTransactionRepository,
        IMediator? mediator = null)
    {
        _inventoryRepository = inventoryRepository;
        _inventoryTransactionRepository = inventoryTransactionRepository;
        _mediator = mediator;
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

            if (inventory.ReservedQuantity >= item.TotalQuantity)
            {
                inventory.CommitReservation(item.TotalQuantity);
            }
            else
            {
                if (inventory.Quantity < item.TotalQuantity)
                    throw new BusinessRuleException($"Sản phẩm {productName} không đủ số lượng trong kho.");

                inventory.RemoveStock(item.TotalQuantity);
            }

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
