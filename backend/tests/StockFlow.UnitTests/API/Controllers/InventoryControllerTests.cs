using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Common.Models;
using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Xunit;

namespace StockFlow.UnitTests.API.Controllers;

[Trait("Feature", "Inventory")]
public class InventoryControllerTests
{
    private readonly Mock<IInventoryService> _mockService;
    private readonly InventoryController _controller;

    public InventoryControllerTests()
    {
        _mockService = new Mock<IInventoryService>();
        _controller = new InventoryController(_mockService.Object);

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
    public async Task GetDetail_ReturnsOk()
    {
        _mockService.Setup(s => s.GetDetailAsync(1, default)).ReturnsAsync(new InventoryDetailDto { ProductId = 1, Quantity = 10 });
        var result = await _controller.GetDetail(1);
        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task AdjustInventory_ReturnsNoContent()
    {
        var request = new AdjustInventoryRequest { ProductId = 1, QuantityChange = 10, Note = "Test" };
        var result = await _controller.AdjustInventory(request);
        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.AdjustInventoryAsync(It.IsAny<Guid>(), request, default), Times.Once);
    }

    [Fact]
    public async Task ManualIssue_ReturnsNoContent()
    {
        var request = new ManualIssueRequest { ProductId = 1, Quantity = 5, Note = "Test" };
        var result = await _controller.ManualIssue(request);
        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.ManualIssueAsync(It.IsAny<Guid>(), request, default), Times.Once);
    }

    [Fact]
    public async Task Stocktake_ReturnsNoContent()
    {
        var request = new StocktakeRequest { ProductId = 1, CountedQuantity = 10, Note = "Test" };
        var result = await _controller.Stocktake(request);
        Assert.IsType<NoContentResult>(result);
        _mockService.Verify(s => s.StocktakeAsync(It.IsAny<Guid>(), request, default), Times.Once);
    }
}
