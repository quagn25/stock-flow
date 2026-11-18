using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Services;

namespace StockFlow.API.Controllers;

[Route("api/admin/payments")]
[ApiController]
[Authorize(Roles = "Admin")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpGet]
    public async Task<IActionResult> GetPayments([FromQuery] PaymentListQuery query)
    {
        var result = await _paymentService.GetPagedPaymentsAsync(query);
        return HandleResult(result);
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var result = await _paymentService.GetPaymentSummaryAsync();
        return HandleResult(result);
    }

    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetPaymentById(long id)
    {
        var result = await _paymentService.GetPaymentByIdAsync(id);
        return HandleResult(result);
    }

    [HttpGet("{id:long}/history")]
    public async Task<IActionResult> GetPaymentHistory(long id)
    {
        var result = await _paymentService.GetPaymentHistoryAsync(id);
        return HandleResult(result);
    }

    [HttpPost("{id:long}/confirm-cod")]
    public async Task<IActionResult> ConfirmCod(long id, [FromBody] ConfirmCodRequest request)
    {
        var adminId = GetUserId();
        var result = await _paymentService.ConfirmCodPaymentAsync(id, adminId, request);
        return HandleResult(result);
    }

    [HttpPost("{id:long}/verify-bank-transfer")]
    public async Task<IActionResult> VerifyBankTransfer(long id, [FromBody] VerifyBankTransferRequest request)
    {
        var adminId = GetUserId();
        var result = await _paymentService.VerifyBankTransferPaymentAsync(id, adminId, request);
        return HandleResult(result);
    }

    [HttpPost("{id:long}/mark-failed")]
    public async Task<IActionResult> MarkFailed(long id, [FromBody] MarkPaymentFailedRequest request)
    {
        var adminId = GetUserId();
        var result = await _paymentService.MarkPaymentFailedAsync(id, adminId, request);
        return HandleResult(result);
    }

    [HttpPost("{id:long}/refund")]
    public async Task<IActionResult> Refund(long id, [FromBody] RefundPaymentRequest request)
    {
        var adminId = GetUserId();
        var result = await _paymentService.RefundPaymentAsync(id, adminId, request);
        return HandleResult(result);
    }

    private Guid GetUserId()
    {
        var nameIdentifier = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(nameIdentifier) || !Guid.TryParse(nameIdentifier, out var userId))
        {
            throw new UnauthorizedAccessException("User ID is missing or invalid in token.");
        }
        return userId;
    }

    private IActionResult HandleResult<T>(Result<T> result)
    {
        if (result.IsSuccess)
            return Ok(result.Value);

        if (result.Error.Code.Contains("NotFound"))
            return NotFound(result.Error);

        if (result.Error.Code.Contains("Conflict"))
            return Conflict(result.Error);

        return BadRequest(result.Error);
    }
}
