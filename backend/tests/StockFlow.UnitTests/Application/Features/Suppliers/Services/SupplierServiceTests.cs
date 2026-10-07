using Moq;
using StockFlow.Application.Features.Suppliers.DTOs;
using StockFlow.Application.Features.Suppliers.Services;
using StockFlow.Domain.Entities;
using StockFlow.Application.Abstractions.Persistence;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Suppliers.Services;

public class SupplierServiceTests
{
    private readonly Mock<IRepository<Supplier, int>> _mockRepository;
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly SupplierService _service;

    public SupplierServiceTests()
    {
        _mockRepository = new Mock<IRepository<Supplier, int>>();
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _service = new SupplierService(_mockRepository.Object, _mockUnitOfWork.Object);
    }

    [Fact]
    public async Task CreateAsync_WithValidData_ReturnsCreatedSupplier()
    {
        // Arrange
        var request = new CreateSupplierRequest
        {
            SupplierCode = "SUP01",
            Name = "Supplier A",
            ContactName = "John Doe",
            Phone = "123456789"
        };
        
        _mockRepository.Setup(r => r.AnyAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Supplier, bool>>>(), default))
            .ReturnsAsync(false);

        // Act
        var result = await _service.CreateSupplierAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value);
        Assert.Equal("Supplier A", result.Value.Name);
        Assert.Equal("John Doe", result.Value.ContactName);
        Assert.True(result.Value.IsActive);
        
        _mockRepository.Verify(r => r.AddAsync(It.IsAny<Supplier>(), It.IsAny<CancellationToken>()), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
    
    [Fact]
    public async Task CreateAsync_WithExistingCode_ReturnsError()
    {
        // Arrange
        var request = new CreateSupplierRequest
        {
            SupplierCode = "SUP01",
            Name = "Supplier A",
            ContactName = "John Doe",
            Phone = "123456789"
        };
        
        _mockRepository.Setup(r => r.AnyAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<Supplier, bool>>>(), default))
            .ReturnsAsync(true); // Exists

        // Act
        var result = await _service.CreateSupplierAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Conflict.Supplier.CodeExists", result.Error.Code);
    }

    [Fact]
    public async Task GetByIdAsync_WhenSupplierExists_ReturnsSupplier()
    {
        // Arrange
        var supplier = new Supplier("SUP01", "Existing", "Jane", "123", null, null);
        _mockRepository.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(supplier);

        // Act
        var result = await _service.GetSupplierByIdAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("Existing", result.Value!.Name);
    }

    [Fact]
    public async Task GetByIdAsync_WhenSupplierDoesNotExist_ReturnsNotFoundError()
    {
        // Arrange
        _mockRepository.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync((Supplier)null!);

        // Act
        var result = await _service.GetSupplierByIdAsync(1);
        
        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Supplier.NotFound", result.Error.Code);
    }

    [Fact]
    public async Task DeactivateAsync_WhenActive_DeactivatesAndSaves()
    {
        // Arrange
        var supplier = new Supplier("SUP01", "Existing", "Jane", "123", null, null);
        _mockRepository.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(supplier);

        // Act
        var result = await _service.DeactivateSupplierAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.False(supplier.IsActive);
        _mockRepository.Verify(r => r.Update(supplier), Times.Once);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeactivateAsync_WhenAlreadyInactive_ReturnsSuccessButDoesNotSave()
    {
        // Arrange
        var supplier = new Supplier("SUP01", "Existing", "Jane", "123", null, null);
        supplier.Deactivate(); // Already inactive
        
        _mockRepository.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(supplier);

        // Act
        var result = await _service.DeactivateSupplierAsync(1);
        
        // Assert
        Assert.True(result.IsSuccess);
        _mockRepository.Verify(r => r.Update(It.IsAny<Supplier>()), Times.Never);
        _mockUnitOfWork.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }
}
