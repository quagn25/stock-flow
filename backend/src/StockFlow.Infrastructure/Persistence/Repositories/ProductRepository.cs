using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class ProductRepository : Repository<Product, int>, IProductRepository
{
    public ProductRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<IReadOnlyList<Product>> GetProductsWithCategoryAsync(ProductListQuery query, CancellationToken cancellationToken = default)
    {
        var dbQuery = _dbSet.Include(p => p.Category).Include(p => p.Inventory).AsQueryable();

        if (query.CategoryId.HasValue)
        {
            dbQuery = dbQuery.Where(p => p.CategoryId == query.CategoryId.Value);
        }

        if (query.IsActive.HasValue)
        {
            dbQuery = dbQuery.Where(p => p.IsActive == query.IsActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.Trim();
            dbQuery = dbQuery.Where(p => p.Name.Contains(search) || p.SKU.Contains(search));
        }

        return await dbQuery
            .OrderByDescending(p => p.CreatedAt)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);
    }

    public async Task<Product?> GetProductWithCategoryByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.Include(p => p.Category)
            .Include(p => p.Inventory)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);
    }
}
