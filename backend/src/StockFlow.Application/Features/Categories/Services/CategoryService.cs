using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Categories.Services;

public class CategoryService(
    ICategoryRepository categoryRepository,
    IUnitOfWork unitOfWork) : ICategoryService
{
    public async Task<Result<CategoryDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var category = await categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");

        return MapToDto(category);
    }

    public async Task<Result<IEnumerable<CategoryDto>>> GetAllAsync(CategoryListQuery query, CancellationToken cancellationToken = default)
    {
        // Server-side filtering & pagination via ICategoryRepository
        var categories = await categoryRepository.GetCategoriesAsync(query, cancellationToken);
        return categories.Select(MapToDto).ToList();
    }

    public async Task<Result<CategoryDto>> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var nameExists = await categoryRepository.AnyAsync(
            c => c.Name.ToLower() == request.Name.ToLower().Trim(), cancellationToken);

        if (nameExists)
            return Error.Conflict("Category.NameExists", "Tên danh mục này đã tồn tại.");

        var newCategory = new Category(request.Name, request.Description);

        await categoryRepository.AddAsync(newCategory, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(newCategory);
    }

    public async Task<Result<CategoryDto>> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = await categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");

        if (!category.Name.Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            var nameExists = await categoryRepository.AnyAsync(
                c => c.Name.ToLower() == request.Name.ToLower().Trim(), cancellationToken);

            if (nameExists)
                return Error.Conflict("Category.NameExists", "Tên danh mục này đã tồn tại.");
        }

        category.UpdateInformation(request.Name, request.Description);

        categoryRepository.Update(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(category);
    }

    public async Task<Result> ToggleStatusAsync(int id, CancellationToken cancellationToken = default)
    {
        var category = await categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");

        if (category.IsActive)
            category.Deactivate();
        else
            category.Activate();

        categoryRepository.Update(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private static CategoryDto MapToDto(Category c) =>
        new(c.Id, c.Name, c.Description, c.IsActive, c.CreatedAt, c.UpdatedAt);
}
