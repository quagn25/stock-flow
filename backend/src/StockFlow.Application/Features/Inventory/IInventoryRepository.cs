using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Inventory.DTOs;
using DomainInventory = StockFlow.Domain.Entities.Inventory;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Inventory;

public interface IInventoryRepository
{
    Task<DomainInventory?> GetByProductIdAsync(int productId, CancellationToken cancellationToken = default);
    Task<DomainInventory?> GetByProductIdWithLockAsync(int productId, CancellationToken cancellationToken = default);
    Task<PagedList<InventoryDto>> GetListAsync(InventoryListQuery query, CancellationToken cancellationToken = default);
    Task<PagedList<InventoryTransactionDto>> GetTransactionsAsync(InventoryTransactionQuery query, CancellationToken cancellationToken = default);
    Task<PagedList<InventoryDto>> GetLowStockAsync(LowStockQuery query, CancellationToken cancellationToken = default);
    Task AddAsync(DomainInventory inventory, CancellationToken cancellationToken = default);
    Task AddTransactionAsync(InventoryTransaction transaction, CancellationToken cancellationToken = default);
    void Update(DomainInventory inventory);
}
