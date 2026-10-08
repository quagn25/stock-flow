using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Inventory.DTOs;
using System.Security.Claims;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff,Customer")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetList([FromQuery] InventoryListQuery query)
    {
        var result = await _inventoryService.GetListAsync(query);
        return Ok(result);
    }

    [HttpGet("{productId}")]
    public async Task<IActionResult> GetDetail(int productId)
    {
        var result = await _inventoryService.GetDetailAsync(productId);
        return Ok(result);
    }

    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactions([FromQuery] InventoryTransactionQuery query)
    {
        var result = await _inventoryService.GetTransactionsAsync(query);
        return Ok(result);
    }

    [HttpGet("alerts/low-stock")]
    public async Task<IActionResult> GetLowStockAlerts([FromQuery] LowStockQuery query)
    {
        var result = await _inventoryService.GetLowStockAlertsAsync(query);
        return Ok(result);
    }

    [HttpPatch("{productId}/minimum-stock")]
    public async Task<IActionResult> UpdateMinimumStock(int productId, [FromBody] UpdateMinimumStockRequest request)
    {
        if (productId != request.ProductId)
            return BadRequest("ID sản phẩm không khớp.");

        await _inventoryService.UpdateMinimumStockAsync(request);
        return NoContent();
    }

    [HttpPost("adjustments")]
    public async Task<IActionResult> AdjustInventory([FromBody] AdjustInventoryRequest request)
    {
        await _inventoryService.AdjustInventoryAsync(CurrentUserId, request);
        return NoContent();
    }

    [HttpPost("issues")]
    public async Task<IActionResult> ManualIssue([FromBody] ManualIssueRequest request)
    {
        await _inventoryService.ManualIssueAsync(CurrentUserId, request);
        return NoContent();
    }

    [HttpPost("stocktakes")]
    public async Task<IActionResult> Stocktake([FromBody] StocktakeRequest request)
    {
        await _inventoryService.StocktakeAsync(CurrentUserId, request);
        return NoContent();
    }
}
