using StockFlow.Domain.Entities;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Products.DTOs;

namespace StockFlow.Application.Features.Products.Repositories;

public interface IProductRepository : IRepository<Product, int>
{
    Task<IReadOnlyList<Product>> GetProductsWithCategoryAsync(ProductListQuery query, CancellationToken cancellationToken = default);
    Task<Product?> GetProductWithCategoryByIdAsync(int id, CancellationToken cancellationToken = default);
}
