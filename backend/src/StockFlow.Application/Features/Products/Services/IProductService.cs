using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Products.DTOs;

namespace StockFlow.Application.Features.Products.Services;

public interface IProductService
{
    Task<Result<IEnumerable<ProductDto>>> GetProductsAsync(ProductListQuery query, CancellationToken cancellationToken = default);
    Task<Result<ProductDto>> GetProductByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Result<ProductDto>> CreateProductAsync(CreateProductRequest request, CancellationToken cancellationToken = default);
    Task<Result> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken cancellationToken = default);
    Task<Result> ToggleStatusAsync(int id, CancellationToken cancellationToken = default);
}
