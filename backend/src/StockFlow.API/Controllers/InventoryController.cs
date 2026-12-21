using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    private Guid CurrentUserId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId)
        ? userId
        : throw new UnauthorizedAccessException("User ID is missing or invalid in token.");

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

    [HttpGet("export-excel")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ExportInventoryExcel(
        [FromQuery] InventoryListQuery query,
        [FromServices] IExcelService excelService)
    {
        var exportQuery = new InventoryListQuery
        {
            SearchTerm = query.SearchTerm,
            LowStockOnly = query.LowStockOnly,
            PageIndex = 1,
            PageSize = 10000
        };

        var list = await _inventoryService.GetListAsync(exportQuery);

        var exportDtos = list.Items.Select(i => {
            string status = i.Quantity <= 0 ? "Hết hàng" : (i.Quantity <= i.MinimumStock ? "Tồn kho thấp" : "Bình thường");
            return new InventoryExportDto(
                i.ProductId,
                i.ProductSKU,
                i.ProductName,
                "-",
                i.Quantity,
                i.MinimumStock,
                status
            );
        });

        var bytes = excelService.ExportInventoryToExcel(exportDtos);
        var fileName = $"StockFlow_TonKho_{DateTime.Now:yyyyMMdd_HHmmss}.xlsx";
        return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
    }

    [HttpPatch("{productId}/minimum-stock")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateMinimumStock(int productId, [FromBody] UpdateMinimumStockRequest request)
    {
        if (productId != request.ProductId)
            return BadRequest("ID sản phẩm không khớp.");

        await _inventoryService.UpdateMinimumStockAsync(request);
        return NoContent();
    }

    [HttpPost("adjustments")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdjustInventory([FromBody] AdjustInventoryRequest request)
    {
        await _inventoryService.AdjustInventoryAsync(CurrentUserId, request);
        return NoContent();
    }

    [HttpPost("issues")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> ManualIssue([FromBody] ManualIssueRequest request)
    {
        await _inventoryService.ManualIssueAsync(CurrentUserId, request);
        return NoContent();
    }

    [HttpPost("stocktakes")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Stocktake([FromBody] StocktakeRequest request)
    {
        await _inventoryService.StocktakeAsync(CurrentUserId, request);
        return NoContent();
    }
}
