using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.Application.Features.Inventory;

public interface IInventoryService
{
    Task<PagedList<InventoryDto>> GetListAsync(InventoryListQuery query, CancellationToken cancellationToken = default);
    Task<InventoryDetailDto> GetDetailAsync(int productId, CancellationToken cancellationToken = default);
    Task<PagedList<InventoryTransactionDto>> GetTransactionsAsync(InventoryTransactionQuery query, CancellationToken cancellationToken = default);
    Task<PagedList<InventoryDto>> GetLowStockAlertsAsync(LowStockQuery query, CancellationToken cancellationToken = default);
    Task UpdateMinimumStockAsync(UpdateMinimumStockRequest request, CancellationToken cancellationToken = default);
    Task AdjustInventoryAsync(Guid userId, AdjustInventoryRequest request, CancellationToken cancellationToken = default);
    Task ManualIssueAsync(Guid userId, ManualIssueRequest request, CancellationToken cancellationToken = default);
    Task StocktakeAsync(Guid userId, StocktakeRequest request, CancellationToken cancellationToken = default);
}
