using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using StockFlow.Application.Features.Suppliers.DTOs;
using StockFlow.Application.Features.Suppliers.Services;

namespace StockFlow.API.Controllers;

[Route("api/[controller]")]
[ApiController]
public class SuppliersController(ISupplierService supplierService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetSuppliers([FromQuery] SupplierListQuery query, CancellationToken cancellationToken)
    {
        var result = await supplierService.GetSuppliersAsync(query, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : Ok(result.Value);
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetSupplierById(int id, CancellationToken cancellationToken)
    {
        var result = await supplierService.GetSupplierByIdAsync(id, cancellationToken);
        return !result.IsSuccess ? NotFound(result.Error) : Ok(result.Value);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateSupplier([FromBody] CreateSupplierRequest request, CancellationToken cancellationToken)
    {
        var result = await supplierService.CreateSupplierAsync(request, cancellationToken);
        return !result.IsSuccess
            ? BadRequest(result.Error)
            : CreatedAtAction(nameof(GetSupplierById), new { id = result.Value.Id }, result.Value);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateSupplier(int id, [FromBody] UpdateSupplierRequest request, CancellationToken cancellationToken)
    {
        var result = await supplierService.UpdateSupplierAsync(id, request, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:int}/activate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ActivateSupplier(int id, CancellationToken cancellationToken)
    {
        var result = await supplierService.ActivateSupplierAsync(id, cancellationToken);
        return !result.IsSuccess ? BadRequest(result.Error) : NoContent();
    }

    [HttpPost("{id:int}/deactivate")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeactivateSupplier(int id, CancellationToken cancellationToken)
    {
        var result = await supplierService.DeactivateSupplierAsync(id, cancellationToken);
        return result.IsSuccess ? NoContent() : BadRequest(result.Error);
    }
}

// !result.IsSuccess ? BadRequest(result.Error) : NoContent() tức là nếu result không thành công thì trả BadRequest với lỗi, nếu thành công thì trả NoContent()