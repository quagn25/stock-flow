using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.PurchaseOrders.Repositories;

public interface IPurchaseOrderRepository : IRepository<PurchaseOrder, int>
{
    Task<PurchaseOrder?> GetPurchaseOrderWithDetailsAsync(int id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<PurchaseOrder>> GetPurchaseOrdersWithSupplierAsync(PurchaseOrderListQuery query, CancellationToken cancellationToken = default);
}
