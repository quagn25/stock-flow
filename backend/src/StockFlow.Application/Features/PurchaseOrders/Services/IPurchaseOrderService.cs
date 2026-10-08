using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.PurchaseOrders.DTOs;

namespace StockFlow.Application.Features.PurchaseOrders.Services;

public interface IPurchaseOrderService
{
    Task<Result<IEnumerable<PurchaseOrderDto>>> GetPurchaseOrdersAsync(PurchaseOrderListQuery query, CancellationToken cancellationToken = default);
    Task<Result<PurchaseOrderDto>> GetPurchaseOrderByIdAsync(long id, CancellationToken cancellationToken = default);
    Task<Result<PurchaseOrderDto>> CreateDraftAsync(CreatePurchaseOrderDraftRequest request, Guid currentUserId, CancellationToken cancellationToken = default);
    Task<Result> UpdateDraftAsync(long id, UpdatePurchaseOrderDraftRequest request, CancellationToken cancellationToken = default);
    Task<Result> ConfirmAsync(long id, CancellationToken cancellationToken = default);
    Task<Result> CancelAsync(long id, CancellationToken cancellationToken = default);
    Task<Result> ReceiveAsync(long id, Guid currentUserId, CancellationToken cancellationToken = default);
}
