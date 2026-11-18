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
        
        var groupedItems = order.OrderItems
            .GroupBy(x => x.ProductId)
            .Select(g => new { ProductId = g.Key, TotalQuantity = g.Sum(x => x.Quantity) });
            
        foreach (var item in groupedItems)
        {
            if (!inventoryMap.TryGetValue(item.ProductId, out var inventory))
                throw new BusinessRuleException($"Sản phẩm có ID {item.ProductId} không có sẵn trong kho.");
                
            if (inventory.Quantity < item.TotalQuantity)
                throw new BusinessRuleException($"Sản phẩm {inventory.Product?.Name ?? item.ProductId.ToString()} không đủ số lượng trong kho.");
                
            inventory.RemoveStock(item.TotalQuantity);
            
            var transaction = new InventoryTransaction(
                productId: item.ProductId,
                type: TransactionType.Sale,
                quantityChange: -item.TotalQuantity,
                quantityAfter: inventory.Quantity,
                createdByUserId: currentUserId,
                orderId: order.Id,
                note: $"Xuất kho bán hàng cho đơn {order.OrderCode}"
            );
            await _inventoryTransactionRepository.AddAsync(transaction);

            if (inventory.Quantity <= inventory.MinimumStock && _mediator != null)
            {
                await _mediator.Publish(new LowStockAlertEvent(
                    item.ProductId,
                    inventory.Product?.Name ?? $"Sản phẩm #{item.ProductId}",
                    inventory.Quantity,
                    inventory.MinimumStock), cancellationToken);
            }
        }
    }
}
