using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Application.Features.PurchaseOrders.Services;
using Xunit;

namespace StockFlow.UnitTests.API.Controllers;

public class PurchaseOrdersControllerTests
{
    private readonly Mock<IPurchaseOrderService> _mockService;
    private readonly PurchaseOrdersController _controller;

    public PurchaseOrdersControllerTests()
    {
        _mockService = new Mock<IPurchaseOrderService>();
        _controller = new PurchaseOrdersController(_mockService.Object);

        // Setup mock user
        var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
        {
            new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString())
        }, "mock"));

        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = user }
        };
    }

    [Fact]
    public async Task CreateDraft_WhenValid_ReturnsCreatedAtAction()
    {
        // Arrange
        var request = new CreatePurchaseOrderDraftRequest { SupplierId = 1 };
        var createdPo = new PurchaseOrderDto { Id = 1L, POCode = "PO-123" };
        _mockService.Setup(s => s.CreateDraftAsync(request, It.IsAny<Guid>(), default)).ReturnsAsync(Result.Success(createdPo));

        // Act
        var result = await _controller.CreateDraft(request, default);

        // Assert
        var createdAtActionResult = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(nameof(_controller.GetPurchaseOrderById), createdAtActionResult.ActionName);
        Assert.Equal(1L, createdAtActionResult.RouteValues?["id"]);
    }

    [Fact]
    public async Task CreateDraft_WhenUserNotAuthenticated_ReturnsUnauthorized()
    {
        // Arrange
        _controller.ControllerContext.HttpContext.User = new ClaimsPrincipal(); // No claims
        var request = new CreatePurchaseOrderDraftRequest { SupplierId = 1 };

        // Act
        var result = await _controller.CreateDraft(request, default);

        // Assert
        var unauthorizedResult = Assert.IsType<UnauthorizedObjectResult>(result);
        Assert.Equal("User ID is missing or invalid.", unauthorizedResult.Value);
    }

    [Fact]
    public async Task Confirm_WhenValid_ReturnsNoContent()
    {
        // Arrange
        _mockService.Setup(s => s.ConfirmAsync(1L, default)).ReturnsAsync(Result.Success());

        // Act
        var result = await _controller.Confirm(1L, default);

        // Assert
        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task Confirm_WhenFails_ReturnsBadRequest()
    {
        // Arrange
        _mockService.Setup(s => s.ConfirmAsync(1L, default)).ReturnsAsync(Error.Validation("PurchaseOrder.Empty", "Empty items"));

        // Act
        var result = await _controller.Confirm(1L, default);

        // Assert
        var badRequestResult = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<Error>(badRequestResult.Value);
        Assert.Equal("Validation.PurchaseOrder.Empty", error.Code);
    }

    [Fact]
    public async Task Receive_WhenValid_ReturnsNoContent()
    {
        // Arrange
        _mockService.Setup(s => s.ReceiveAsync(1L, It.IsAny<Guid>(), default)).ReturnsAsync(Result.Success());

        // Act
        var result = await _controller.Receive(1L, default);

        // Assert
        Assert.IsType<NoContentResult>(result);
    }
}
