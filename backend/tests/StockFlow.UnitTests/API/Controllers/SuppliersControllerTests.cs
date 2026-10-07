using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Suppliers.DTOs;
using StockFlow.Application.Features.Suppliers.Services;
using Xunit;

namespace StockFlow.UnitTests.API.Controllers;

public class SuppliersControllerTests
{
    private readonly Mock<ISupplierService> _mockService;
    private readonly SuppliersController _controller;

    public SuppliersControllerTests()
    {
        _mockService = new Mock<ISupplierService>();
        _controller = new SuppliersController(_mockService.Object);
    }

    [Fact]
    public async Task GetSuppliers_ReturnsOkResult_WithSuppliers()
    {
        // Arrange
        var query = new SupplierListQuery();
        var suppliers = new List<SupplierDto> { new SupplierDto { Id = 1, Name = "Test" } };
        _mockService.Setup(s => s.GetSuppliersAsync(query, default)).ReturnsAsync(Result.Success(suppliers.AsEnumerable()));

        // Act
        var result = await _controller.GetSuppliers(query, default);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var returnValue = Assert.IsAssignableFrom<IEnumerable<SupplierDto>>(okResult.Value);
        Assert.Single(returnValue);
    }

    [Fact]
    public async Task GetSupplierById_WhenExists_ReturnsOkResult()
    {
        // Arrange
        var supplier = new SupplierDto { Id = 1, Name = "Test" };
        _mockService.Setup(s => s.GetSupplierByIdAsync(1, default)).ReturnsAsync(Result.Success(supplier));

        // Act
        var result = await _controller.GetSupplierById(1, default);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var returnValue = Assert.IsType<SupplierDto>(okResult.Value);
        Assert.Equal(1, returnValue.Id);
    }

    [Fact]
    public async Task GetSupplierById_WhenDoesNotExist_ReturnsNotFoundResult()
    {
        // Arrange
        _mockService.Setup(s => s.GetSupplierByIdAsync(1, default)).ReturnsAsync(Error.NotFound("Supplier.NotFound", "Not found"));

        // Act
        var result = await _controller.GetSupplierById(1, default);

        // Assert
        var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
        var error = Assert.IsType<Error>(notFoundResult.Value);
        Assert.Equal("NotFound.Supplier.NotFound", error.Code);
    }

    [Fact]
    public async Task CreateSupplier_WhenValid_ReturnsCreatedAtAction()
    {
        // Arrange
        var request = new CreateSupplierRequest { Name = "Test" };
        var createdSupplier = new SupplierDto { Id = 1, Name = "Test" };
        _mockService.Setup(s => s.CreateSupplierAsync(request, default)).ReturnsAsync(Result.Success(createdSupplier));

        // Act
        var result = await _controller.CreateSupplier(request, default);

        // Assert
        var createdAtActionResult = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(nameof(_controller.GetSupplierById), createdAtActionResult.ActionName);
        Assert.Equal(1, createdAtActionResult.RouteValues?["id"]);
    }

    [Fact]
    public async Task CreateSupplier_WhenInvalid_ReturnsBadRequest()
    {
        // Arrange
        var request = new CreateSupplierRequest { Name = "Test" };
        _mockService.Setup(s => s.CreateSupplierAsync(request, default)).ReturnsAsync(Error.Conflict("Conflict.Supplier.CodeExists", "Exists"));

        // Act
        var result = await _controller.CreateSupplier(request, default);

        // Assert
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<Error>(badRequestResult.Value);
        Assert.Equal("Conflict.Conflict.Supplier.CodeExists", error.Code);
    }
}
