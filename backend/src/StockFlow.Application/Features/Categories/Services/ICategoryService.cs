using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Categories.DTOs;

namespace StockFlow.Application.Features.Categories.Services;

public interface ICategoryService
{
    Task<Result<CategoryDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Result<IEnumerable<CategoryDto>>> GetAllAsync(CategoryListQuery query, CancellationToken cancellationToken = default);
    Task<Result<CategoryDto>> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken = default);
    Task<Result<CategoryDto>> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken = default);
    Task<Result> ToggleStatusAsync(int id, CancellationToken cancellationToken = default);
}
