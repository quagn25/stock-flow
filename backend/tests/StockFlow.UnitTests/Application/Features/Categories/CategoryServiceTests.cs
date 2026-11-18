using Moq;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Categories.Services;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Domain.Entities;
using System.Linq.Expressions;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Categories;

[Trait("Feature", "Catalog")]
public class CategoryServiceTests
{
    private readonly Mock<ICategoryRepository> _categoryRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly CategoryService _categoryService;

    public CategoryServiceTests()
    {
        _categoryRepoMock = new Mock<ICategoryRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _categoryService = new CategoryService(_categoryRepoMock.Object, _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task CreateAsync_DuplicateName_ReturnsErrorNameExists()
    {
        // Arrange
        var request = new CreateCategoryRequest("Dien thoai", "Desc");
        _categoryRepoMock
            .Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Category, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // Act
        var result = await _categoryService.CreateAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Category.NameExists", result.Error.Code);
    }

    [Fact]
    public async Task CreateAsync_ValidRequest_ReturnsSuccess()
    {
        // Arrange
        var request = new CreateCategoryRequest("Dien thoai", "Desc");
        _categoryRepoMock
            .Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Category, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        // Act
        var result = await _categoryService.CreateAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("Dien thoai", result.Value.Name);
        _categoryRepoMock.Verify(r => r.AddAsync(It.IsAny<Category>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_CategoryNotFound_ReturnsErrorNotFound()
    {
        // Arrange
        _categoryRepoMock
            .Setup(repo => repo.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _categoryService.UpdateAsync(1, new UpdateCategoryRequest("Test", null));

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Category.NotFound", result.Error.Code);
    }

    [Fact]
    public async Task ToggleStatusAsync_ActiveCategory_DeactivatesSuccessfully()
    {
        // Arrange
        var category = new Category("Test", null); // Initially active
        _categoryRepoMock
            .Setup(repo => repo.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(category);

        // Act
        var result = await _categoryService.ToggleStatusAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.False(category.IsActive); // Should be deactivated
        _categoryRepoMock.Verify(r => r.Update(category), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetAllAsync_ReturnsServerSideFilteredResults()
    {
        // Arrange
        var query = new CategoryListQuery("phone", null, 1, 10);
        var categories = new List<Category> { new("Smartphone", "Desc") };
        _categoryRepoMock
            .Setup(repo => repo.GetCategoriesAsync(query, It.IsAny<CancellationToken>()))
            .ReturnsAsync(categories);

        // Act
        var result = await _categoryService.GetAllAsync(query);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Single(result.Value);
        _categoryRepoMock.Verify(r => r.GetCategoriesAsync(query, It.IsAny<CancellationToken>()), Times.Once);
    }
}
