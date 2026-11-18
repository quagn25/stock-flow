using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class CategoryRepository : Repository<Category, int>, ICategoryRepository
{
    public CategoryRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<IReadOnlyList<Category>> GetCategoriesAsync(
        CategoryListQuery query,
        CancellationToken cancellationToken = default)
    {
        var dbQuery = _dbSet.AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.Trim();
            dbQuery = dbQuery.Where(c => c.Name.Contains(search));
        }

        if (query.IsActive.HasValue)
        {
            dbQuery = dbQuery.Where(c => c.IsActive == query.IsActive.Value);
        }

        return await dbQuery
            .OrderByDescending(c => c.CreatedAt)
            .Skip((query.PageIndex - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);
    }
}
