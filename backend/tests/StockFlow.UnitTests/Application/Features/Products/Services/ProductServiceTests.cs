using Moq;

using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Domain.Entities;

using Xunit;

namespace StockFlow.UnitTests.Application.Features.Products.Services;

public class ProductServiceTests
{
    private readonly Mock<IProductRepository> _mockProductRepo;
    private readonly Mock<IRepository<Category, int>> _mockCategoryRepo;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly ProductService _service;

    public ProductServiceTests()
    {
        _mockProductRepo = new Mock<IProductRepository>();
        _mockCategoryRepo = new Mock<IRepository<Category, int>>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();

        _service = new ProductService(_mockProductRepo.Object, _mockCategoryRepo.Object, _mockUnitOfWork.Object);
    }

    [Fact]
    public async Task CreateProductAsync_WithExistingSKU_ReturnsConflictError()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU01", Name = "Prod A", CategoryId = 1, SellingPrice = 100, CostPrice = 50 };
        _mockProductRepo.Setup(r => r.AnyAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Product, bool>>>(), default))
            .ReturnsAsync(true);

        // Act
        var result = await _service.CreateProductAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Conflict.Product.SkuExists", result.Error.Code);
    }

    [Fact]
    public async Task CreateProductAsync_WithInactiveCategory_ReturnsValidationError()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU01", Name = "Prod A", CategoryId = 1, SellingPrice = 100, CostPrice = 50 };

        _mockProductRepo.Setup(r => r.AnyAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Product, bool>>>(), default))
            .ReturnsAsync(false);

        var category = new Category("Cat A", "Desc");
        category.Deactivate();

        _mockCategoryRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(category);

        // Act
        var result = await _service.CreateProductAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Category.Inactive", result.Error.Code);
    }

    [Fact]
    public async Task CreateProductAsync_WithValidData_ReturnsSuccess()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU01", Name = "Prod A", CategoryId = 1, SellingPrice = 100, CostPrice = 50 };

        _mockProductRepo.Setup(r => r.AnyAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Product, bool>>>(), default))
            .ReturnsAsync(false);

        var category = new Category("Cat A", "Desc");

        _mockCategoryRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(category);

        // Act
        var result = await _service.CreateProductAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("SKU01", result.Value!.SKU);
        Assert.Equal("Cat A", result.Value.CategoryName);

        _mockProductRepo.Verify(r => r.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
