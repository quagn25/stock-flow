using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Domain.Enums;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/inventory/batches")]
[Authorize(Roles = "Admin,Staff")]
public class InventoryBatchesController(IInventoryBatchService batchService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetBatches([FromQuery] int? productId, [FromQuery] BatchStatus? status, CancellationToken cancellationToken)
    {
        var result = await batchService.GetBatchesAsync(productId, status, cancellationToken);
        return Ok(MaskCostsIfNotAdmin(result));
    }

    [HttpGet("expiring")]
    public async Task<IActionResult> GetExpiringBatches([FromQuery] int days = 30, CancellationToken cancellationToken = default)
    {
        var result = await batchService.GetExpiringBatchesAsync(days, cancellationToken);
        return Ok(MaskCostsIfNotAdmin(result));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateBatch([FromBody] CreateInventoryBatchRequest request, CancellationToken cancellationToken)
    {
        var created = await batchService.CreateBatchAsync(request, cancellationToken);
        return CreatedAtAction(nameof(GetBatches), new { productId = created.ProductId }, created);
    }

    [HttpPost("{id:long}/quarantine")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> QuarantineBatch(long id, CancellationToken cancellationToken)
    {
        await batchService.QuarantineBatchAsync(id, cancellationToken);
        return NoContent();
    }

    private IReadOnlyList<InventoryBatchDto> MaskCostsIfNotAdmin(IReadOnlyList<InventoryBatchDto> batches)
    {
        if (User.IsInRole("Admin")) return batches;

        return batches.Select(b => new InventoryBatchDto
        {
            Id = b.Id,
            ProductId = b.ProductId,
            BatchNumber = b.BatchNumber,
            ManufacturingDate = b.ManufacturingDate,
            ExpiryDate = b.ExpiryDate,
            Quantity = b.Quantity,
            ReservedQuantity = b.ReservedQuantity,
            AvailableQuantity = b.AvailableQuantity,
            UnitCost = 0m,
            Status = b.Status,
            DaysUntilExpiry = b.DaysUntilExpiry
        }).ToList();
    }
}
