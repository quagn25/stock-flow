using Moq;
using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Categories.Services;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Domain.Entities;
using System.Linq.Expressions;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Categories.Services;

public class CategoryServiceTests
{
    private readonly Mock<ICategoryRepository> _mockRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly CategoryService _service;

    public CategoryServiceTests()
    {
        _mockRepository = new Mock<ICategoryRepository>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _service = new CategoryService(_mockRepository.Object, _mockUnitOfWork.Object);
    }

    [Fact]
    public async Task CreateAsync_WithValidData_ReturnsSuccess()
    {
        // Arrange
        var request = new CreateCategoryRequest("Category A", "Desc");
        
        _mockRepository.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<Category, bool>>>(), default))
            .ReturnsAsync(false);

        // Act
        var result = await _service.CreateAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value);
        Assert.Equal("Category A", result.Value.Name);
        
        _mockRepository.Verify(r => r.AddAsync(It.IsAny<Category>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateAsync_WithExistingName_ReturnsConflictError()
    {
        // Arrange
        var request = new CreateCategoryRequest("Category A", "Desc");
        
        _mockRepository.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<Category, bool>>>(), default))
            .ReturnsAsync(true); // Exists

        // Act
        var result = await _service.CreateAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Category.NameExists", result.Error.Code);
    }

    [Fact]
    public async Task ToggleStatusAsync_WhenActive_DeactivatesAndSaves()
    {
        // Arrange
        var category = new Category("Category A", "Desc");
        _mockRepository.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(category);

        // Act
        var result = await _service.ToggleStatusAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.False(category.IsActive); // Should be deactivated
        _mockRepository.Verify(r => r.Update(category), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
