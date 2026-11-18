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
        return !result.IsSuccess ? BadRequest(result.Error) : Ok(result.Value);
    }

    [HttpGet("{id:long}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetPurchaseOrderById(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.GetPurchaseOrderByIdAsync(id, cancellationToken);
        return !result.IsSuccess ? NotFound(result.Error) : Ok(result.Value);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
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
            : CreatedAtAction(nameof(GetPurchaseOrderById), new { id = result.Value.Id }, result.Value);
    }

    [HttpPut("{id:long}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> UpdateDraft(long id, [FromBody] UpdatePurchaseOrderDraftRequest request, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.UpdateDraftAsync(id, request, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/confirm")]
    [Authorize(Roles = "Admin,Manager,Staff")]
    public async Task<IActionResult> Confirm(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.ConfirmAsync(id, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/cancel")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Cancel(long id, CancellationToken cancellationToken)
    {
        var result = await purchaseOrderService.CancelAsync(id, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:long}/receive")]
    [Authorize(Roles = "Admin,Manager,Staff")]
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
}
