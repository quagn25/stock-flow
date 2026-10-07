using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Categories.Services;

public class CategoryService : ICategoryService
{
    private readonly IRepository<Category, int> _categoryRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CategoryService(IRepository<Category, int> categoryRepository, IUnitOfWork unitOfWork)
    {
        _categoryRepository = categoryRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<CategoryDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var category = await _categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
        {
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");
        }

        return MapToDto(category);
    }

    public async Task<Result<IEnumerable<CategoryDto>>> GetAllAsync(CategoryListQuery query, CancellationToken cancellationToken = default)
    {
        var allCategories = await _categoryRepository.GetAllAsync(cancellationToken);
        
        // Client-side evaluation (in-memory) for simple filter since GetAllAsync returns IReadOnlyList.
        // In a real production app with large dataset, we'd add query capabilities to IRepository or use CQRS Dapper.
        var filtered = allCategories.AsEnumerable();

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            filtered = filtered.Where(c => c.Name.Contains(query.SearchTerm, StringComparison.OrdinalIgnoreCase));
        }

        if (query.IsActive.HasValue)
        {
            filtered = filtered.Where(c => c.IsActive == query.IsActive.Value);
        }

        // Basic pagination in-memory
        var resultList = filtered
            .OrderByDescending(c => c.CreatedAt)
            .Skip((query.PageIndex - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(MapToDto)
            .ToList();

        return resultList;
    }

    public async Task<Result<CategoryDto>> CreateAsync(CreateCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var nameExists = await _categoryRepository.AnyAsync(c => c.Name.ToLower() == request.Name.ToLower().Trim(), cancellationToken);
        if (nameExists)
        {
            return Error.Conflict("Category.NameExists", "Tên danh mục này đã tồn tại.");
        }

        var newCategory = new Category(request.Name, request.Description);
        
        await _categoryRepository.AddAsync(newCategory, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(newCategory);
    }

    public async Task<Result<CategoryDto>> UpdateAsync(int id, UpdateCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = await _categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
        {
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");
        }

        if (!category.Name.Equals(request.Name.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            var nameExists = await _categoryRepository.AnyAsync(c => c.Name.ToLower() == request.Name.ToLower().Trim(), cancellationToken);
            if (nameExists)
            {
                return Error.Conflict("Category.NameExists", "Tên danh mục này đã tồn tại.");
            }
        }

        category.UpdateInformation(request.Name, request.Description);
        
        _categoryRepository.Update(category);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(category);
    }

    public async Task<Result> ToggleStatusAsync(int id, CancellationToken cancellationToken = default)
    {
        var category = await _categoryRepository.GetByIdAsync(id, cancellationToken);
        if (category == null)
        {
            return Error.NotFound("Category.NotFound", $"Không tìm thấy danh mục với ID = {id}.");
        }

        if (category.IsActive)
        {
            category.Deactive();
        }
        else
        {
            category.Active();
        }

        _categoryRepository.Update(category);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private static CategoryDto MapToDto(Category c) => 
        new CategoryDto(c.Id, c.Name, c.Description, c.IsActive, c.CreatedAt, c.UpdatedAt);
}
