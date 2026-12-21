using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Domain.Entities;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class InventoryRepository : IInventoryRepository
{
    private readonly AppDbContext _context;

    public InventoryRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<DomainInventory?> GetByProductIdAsync(int productId, CancellationToken cancellationToken = default)
    {
        return await _context.Set<DomainInventory>()
            .Include(i => i.Product)
            .FirstOrDefaultAsync(i => i.ProductId == productId, cancellationToken);
    }

    public async Task<DomainInventory?> GetByProductIdWithLockAsync(int productId, CancellationToken cancellationToken = default)
    {
        // Not using raw SQL FOR UPDATE here because EF Core manages concurrency via Version column.
        return await GetByProductIdAsync(productId, cancellationToken);
    }

    public async Task<PagedList<InventoryDto>> GetListAsync(InventoryListQuery query, CancellationToken cancellationToken = default)
    {
        var dbQuery = _context.Set<DomainInventory>()
            .Include(i => i.Product)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.ToLower();
            dbQuery = dbQuery.Where(i => i.Product.SKU.ToLower().Contains(search) || i.Product.Name.ToLower().Contains(search));
        }

        if (query.LowStockOnly == true)
        {
            dbQuery = dbQuery.Where(i => i.Quantity <= i.MinimumStock);
        }

        var totalCount = await dbQuery.CountAsync(cancellationToken);

        var items = await dbQuery
            .OrderBy(i => i.Product.SKU)
            .Skip((query.PageIndex - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(i => new InventoryDto
            {
                ProductId = i.ProductId,
                ProductSKU = i.Product.SKU,
                ProductName = i.Product.Name,
                Quantity = i.Quantity,
                ReservedQuantity = i.ReservedQuantity,
                MinimumStock = i.MinimumStock,
                MaximumStock = i.MaximumStock
            })
            .ToListAsync(cancellationToken);

        return new PagedList<InventoryDto>(items, query.PageIndex, query.PageSize, totalCount);
    }

    public async Task<PagedList<InventoryTransactionDto>> GetTransactionsAsync(InventoryTransactionQuery query, CancellationToken cancellationToken = default)
    {
        var dbQuery = _context.Set<InventoryTransaction>()
            .Include(it => it.Product)
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            dbQuery = dbQuery.Where(it =>
                it.Product.Name.ToLower().Contains(term) ||
                it.Product.SKU.ToLower().Contains(term) ||
                (it.Note != null && it.Note.ToLower().Contains(term)));
        }

        if (query.ProductId.HasValue)
            dbQuery = dbQuery.Where(it => it.ProductId == query.ProductId.Value);

        if (query.Type.HasValue)
            dbQuery = dbQuery.Where(it => it.Type == query.Type.Value);

        if (query.FromDate.HasValue)
        {
            var startOfDay = query.FromDate.Value.Date;
            dbQuery = dbQuery.Where(it => it.CreatedAt >= startOfDay);
        }

        if (query.ToDate.HasValue)
        {
            var endOfDay = query.ToDate.Value.Date.AddDays(1).AddTicks(-1);
            dbQuery = dbQuery.Where(it => it.CreatedAt <= endOfDay);
        }

        if (query.CreatedByUserId.HasValue)
            dbQuery = dbQuery.Where(it => it.CreatedByUserId == query.CreatedByUserId.Value);
            
        if (query.OrderId.HasValue)
            dbQuery = dbQuery.Where(it => it.OrderId == query.OrderId.Value);
            
        if (query.PurchaseOrderId.HasValue)
            dbQuery = dbQuery.Where(it => it.PurchaseOrderId == query.PurchaseOrderId.Value);

        var totalCount = await dbQuery.CountAsync(cancellationToken);

        // Map to dto
        var items = await dbQuery
            .OrderByDescending(it => it.CreatedAt)
            .Skip((query.PageIndex - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(it => new InventoryTransactionDto
            {
                Id = it.Id,
                ProductId = it.ProductId,
                ProductSKU = it.Product.SKU,
                ProductName = it.Product.Name,
                Type = it.Type,
                QuantityChange = it.QuantityChange,
                QuantityAfter = it.QuantityAfter,
                Note = it.Note,
                CreatedByUserId = it.CreatedByUserId,
                CreatedByUserName = _context.Users
                    .Where(u => u.Id == it.CreatedByUserId)
                    .Select(u => u.FullName)
                    .FirstOrDefault() ?? "Hệ thống",
                OrderId = it.OrderId,
                PurchaseOrderId = it.PurchaseOrderId,
                CreatedAt = it.CreatedAt
            })
            .ToListAsync(cancellationToken);

        return new PagedList<InventoryTransactionDto>(items, query.PageIndex, query.PageSize, totalCount);
    }

    public async Task<PagedList<InventoryDto>> GetLowStockAsync(LowStockQuery query, CancellationToken cancellationToken = default)
    {
        var listQuery = new InventoryListQuery 
        { 
            PageIndex = query.PageIndex, 
            PageSize = query.PageSize, 
            LowStockOnly = true 
        };
        return await GetListAsync(listQuery, cancellationToken);
    }

    public async Task AddAsync(DomainInventory inventory, CancellationToken cancellationToken = default)
    {
        await _context.Set<DomainInventory>().AddAsync(inventory, cancellationToken);
    }

    public async Task AddTransactionAsync(InventoryTransaction transaction, CancellationToken cancellationToken = default)
    {
        await _context.Set<InventoryTransaction>().AddAsync(transaction, cancellationToken);
    }

    public void Update(DomainInventory inventory)
    {
        _context.Set<DomainInventory>().Update(inventory);
    }
}
