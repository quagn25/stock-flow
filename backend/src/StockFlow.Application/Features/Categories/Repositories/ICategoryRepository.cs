using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Categories.Repositories;

public interface ICategoryRepository : IRepository<Category, int>
{
    Task<IReadOnlyList<Category>> GetCategoriesAsync(CategoryListQuery query, CancellationToken cancellationToken = default);
}
