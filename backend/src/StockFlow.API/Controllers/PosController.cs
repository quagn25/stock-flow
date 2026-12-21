using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Pos.DTOs;
using StockFlow.Application.Features.Pos.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/pos")]
[Authorize(Roles = "Admin,Staff")]
public class PosController : ControllerBase
{
    private readonly IPosService _posService;

    public PosController(IPosService posService)
    {
        _posService = posService;
    }

    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout([FromBody] PosCheckoutRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.IdempotencyKey)
            && Request.Headers.TryGetValue("Idempotency-Key", out var headerValues))
        {
            request.IdempotencyKey = headerValues.FirstOrDefault();
        }

        var userId = GetUserId();
        var userName = User.FindFirstValue(ClaimTypes.Name) 
            ?? User.FindFirstValue("fullName") 
            ?? User.FindFirstValue(ClaimTypes.Email) 
            ?? "Thu ngân";

        var isAdmin = User.IsInRole("Admin");
        var result = await _posService.CheckoutAsync(userId, userName, request, allowManualDiscount: isAdmin);

        if (result.IsSuccess)
        {
            return Ok(result.Value);
        }

        if (result.Error.Code.StartsWith("Forbidden.", StringComparison.Ordinal))
        {
            return StatusCode(StatusCodes.Status403Forbidden, result.Error);
        }

        if (result.Error.Code.Contains("NotFound"))
        {
            return NotFound(result.Error);
        }

        if (result.Error.Code.StartsWith("Conflict.", StringComparison.Ordinal))
        {
            return Conflict(result.Error);
        }

        return BadRequest(result.Error);
    }

    private Guid GetUserId()
    {
        var nameIdentifier = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(nameIdentifier) || !Guid.TryParse(nameIdentifier, out var userId))
        {
            throw new UnauthorizedAccessException("Không tìm thấy định danh người dùng trong token.");
        }
        return userId;
    }
}
