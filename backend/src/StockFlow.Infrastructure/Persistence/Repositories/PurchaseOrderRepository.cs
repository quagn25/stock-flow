using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Application.Features.PurchaseOrders.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class PurchaseOrderRepository(AppDbContext dbContext) 
    : Repository<PurchaseOrder, long>(dbContext), IPurchaseOrderRepository
{
    public async Task<PurchaseOrder?> GetPurchaseOrderWithDetailsAsync(long id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(x => x.Supplier)
            .Include(x => x.PurchaseOrderItems)
                .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<PurchaseOrder>> GetPurchaseOrdersWithSupplierAsync(PurchaseOrderListQuery query, CancellationToken cancellationToken = default)
    {
        var queryable = _dbSet.Include(x => x.Supplier).AsQueryable();

        if (query.SupplierId.HasValue)
        {
            queryable = queryable.Where(x => x.SupplierId == query.SupplierId.Value);
        }

        if (query.Status.HasValue)
        {
            queryable = queryable.Where(x => x.Status == query.Status.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.Trim().ToLowerInvariant();
            queryable = queryable.Where(x => 
                x.POCode.ToLower().Contains(search) || 
                x.Supplier.Name.ToLower().Contains(search));
        }

        return await queryable
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);
    }
}
