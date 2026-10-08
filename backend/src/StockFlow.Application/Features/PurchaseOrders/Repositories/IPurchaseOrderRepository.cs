using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.PurchaseOrders.Repositories;

public interface IPurchaseOrderRepository : IRepository<PurchaseOrder, long>
{
    Task<PurchaseOrder?> GetPurchaseOrderWithDetailsAsync(long id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PurchaseOrder>> GetPurchaseOrdersWithSupplierAsync(PurchaseOrderListQuery query, CancellationToken cancellationToken = default);
}
