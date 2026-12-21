using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Application.Features.PurchaseOrders.Services;

namespace StockFlow.API.Controllers;

[Route("api/[controller]")]
[ApiController]
public class PurchaseOrdersController(IPurchaseOrderService purchaseOrderService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetPurchaseOrders([FromQuery] PurchaseOrderListQuery query, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.GetPurchaseOrdersAsync(query, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);
        return Ok(result.Value.Select(MaskCostsIfNotAdmin).ToList());
    }

    [HttpGet("{id:long}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetPurchaseOrderById(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.GetPurchaseOrderByIdAsync(id, cancellationToken);
        return !result.IsSuccess ? NotFound(result.Error) : Ok(MaskCostsIfNotAdmin(result.Value));
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> CreateDraft([FromBody] CreatePurchaseOrderDraftRequest request, CancellationToken cancellationToken)
    {
        var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdString, out var userId))
        {
            return Unauthorized("User ID is missing or invalid.");
        }

        var result = await purchaseOrderService.CreateDraftAsync(request, userId, cancellationToken);
        return !result.IsSuccess
            ? BadRequest(result.Error)
            : CreatedAtAction(nameof(GetPurchaseOrderById), new { id = result.Value.Id }, MaskCostsIfNotAdmin(result.Value));
    }

    [HttpPut("{id:long}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateDraft(long id, [FromBody] UpdatePurchaseOrderDraftRequest request, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.UpdateDraftAsync(id, request, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/confirm")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Confirm(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.ConfirmAsync(id, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/cancel")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Cancel(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.CancelAsync(id, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/receive")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Receive(long id, CancellationToken cancellationToken)
    {
        var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userIdString, out var userId))
        {
            return Unauthorized("User ID is missing or invalid.");
        }

        var result = await purchaseOrderService.ReceiveAsync(id, userId, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    private PurchaseOrderDto MaskCostsIfNotAdmin(PurchaseOrderDto dto)
    {
        if (User.IsInRole("Admin")) return dto;

        return new PurchaseOrderDto
        {
            Id = dto.Id,
            POCode = dto.POCode,
            SupplierId = dto.SupplierId,
            SupplierName = dto.SupplierName,
            Status = dto.Status,
            TotalAmount = 0m,
            ExpectedDeliveryDate = dto.ExpectedDeliveryDate,
            ReceivedDate = dto.ReceivedDate,
            CreatedByUserId = dto.CreatedByUserId,
            CreatedAt = dto.CreatedAt,
            UpdatedAt = dto.UpdatedAt,
            Items = dto.Items.Select(i => new PurchaseOrderItemDto
            {
                ProductId = i.ProductId,
                ProductName = i.ProductName,
                SKU = i.SKU,
                Quantity = i.Quantity,
                UnitCost = 0m,
                SubTotal = 0m
            }).ToList()
        };
    }
}
