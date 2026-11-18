using System.Linq.Expressions;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Domain.Entities;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Products;

public class ProductServiceTests
{
    private readonly Mock<IProductRepository> _productRepositoryMock;
    private readonly Mock<IRepository<Category, int>> _categoryRepositoryMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly ProductService _productService;

    public ProductServiceTests()
    {
        _productRepositoryMock = new Mock<IProductRepository>();
        _categoryRepositoryMock = new Mock<IRepository<Category, int>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _productService = new ProductService(_productRepositoryMock.Object, _categoryRepositoryMock.Object, _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task CreateProduct_ValidRequest_ReturnsSuccess()
    {
        // Arrange
        var request = new CreateProductRequest
        {
            SKU = "SKU-001",
            Name = "Test Product",
            CostPrice = 100,
            SellingPrice = 150,
            CategoryId = 1
        };

        var category = new Category("Electronics", "Electronics category");
        
        _productRepositoryMock.Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Product, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        _categoryRepositoryMock.Setup(repo => repo.GetByIdAsync(request.CategoryId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(category);

        _unitOfWorkMock.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(1);

        // Act
        var result = await _productService.CreateProductAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value);
        Assert.Equal("SKU-001", result.Value.SKU);
        
        _productRepositoryMock.Verify(repo => repo.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateProduct_DuplicateSku_ReturnsConflictError()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU-001", Name = "Test", CategoryId = 1 };
        
        _productRepositoryMock.Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Product, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        // Act
        var result = await _productService.CreateProductAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Conflict.Product.SkuExists", result.Error.Code);
        
        _productRepositoryMock.Verify(repo => repo.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateProduct_CategoryNotFound_ReturnsNotFoundError()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU-002", Name = "Test", CategoryId = 99 };
        
        _productRepositoryMock.Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Product, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        _categoryRepositoryMock.Setup(repo => repo.GetByIdAsync(request.CategoryId, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Category?)null);

        // Act
        var result = await _productService.CreateProductAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Category.NotFound", result.Error.Code);
    }

    [Fact]
    public async Task CreateProduct_InactiveCategory_ReturnsValidationError()
    {
        // Arrange
        var request = new CreateProductRequest { SKU = "SKU-003", Name = "Test", CategoryId = 1 };
        var category = new Category("Test", "Test");
        category.Deactivate();
        
        _productRepositoryMock.Setup(repo => repo.AnyAsync(It.IsAny<Expression<Func<Product, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        _categoryRepositoryMock.Setup(repo => repo.GetByIdAsync(request.CategoryId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(category);

        // Act
        var result = await _productService.CreateProductAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Category.Inactive", result.Error.Code);
    }
}
