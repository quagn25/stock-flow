using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Services;

namespace StockFlow.API.Controllers;

[Route("api/payments/webhooks")]
[ApiController]
[AllowAnonymous]
[EnableRateLimiting("PaymentWebhookRateLimit")]
[RequestSizeLimit(65536)]
public class PaymentWebhooksController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentWebhooksController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpGet("{provider}")]
    [HttpPost("{provider}")]
    public async Task<IActionResult> HandleWebhook(string provider)
    {
        var payload = await CreateWebhookPayloadAsync();
        var result = await _paymentService.ProcessWebhookAsync(provider, payload, HttpContext.RequestAborted);

        if (provider.Equals("vnpay", StringComparison.OrdinalIgnoreCase))
            return FormatVnPayResponse(result);

        if (provider.Equals("momo", StringComparison.OrdinalIgnoreCase))
            return FormatMoMoResponse(result);

        if (result.IsSuccess)
            return Ok(new { success = true, payment = result.Value });

        return BadRequest(new { success = false, error = result.Error });
    }

    [HttpGet("vnpay")]
    [HttpPost("vnpay")]
    public async Task<IActionResult> HandleVnPayWebhook()
    {
        var payload = await CreateWebhookPayloadAsync();
        var result = await _paymentService.ProcessWebhookAsync("VNPay", payload, HttpContext.RequestAborted);
        return FormatVnPayResponse(result);
    }

    [HttpPost("momo")]
    public async Task<IActionResult> HandleMoMoWebhook()
    {
        var payload = await CreateWebhookPayloadAsync();
        var result = await _paymentService.ProcessWebhookAsync("MoMo", payload, HttpContext.RequestAborted);
        return FormatMoMoResponse(result);
    }

    private IActionResult FormatVnPayResponse(StockFlow.Application.Common.Models.Result<StockFlow.Application.Features.Payments.DTOs.PaymentDto> result)
    {
        if (result.IsSuccess)
        {
            return Ok(new { RspCode = "00", Message = "Confirm Success" });
        }

        string rspCode = result.Error.Code switch
        {
            "Payment.NotFound" => "01",
            "Payment.AlreadyConfirmed" => "02",
            "Payment.AmountMismatch" => "04",
            "Payment.InvalidSignature" => "97",
            _ => "99"
        };

        return Ok(new { RspCode = rspCode, Message = result.Error.Description ?? "Confirm Failed" });
    }

    private IActionResult FormatMoMoResponse(StockFlow.Application.Common.Models.Result<StockFlow.Application.Features.Payments.DTOs.PaymentDto> result)
    {
        if (result.IsSuccess)
        {
            return Ok(new { resultCode = 0, message = "Success" });
        }

        return Ok(new { resultCode = 99, message = result.Error.Description ?? "Failed" });
    }

    private async Task<PaymentWebhookPayload> CreateWebhookPayloadAsync()
    {
        var payload = new PaymentWebhookPayload();

        foreach (var query in Request.Query)
        {
            payload.QueryParams[query.Key] = query.Value.ToString();
        }

        foreach (var header in Request.Headers)
        {
            payload.Headers[header.Key] = header.Value.ToString();
        }

        Request.EnableBuffering();
        using (var reader = new StreamReader(Request.Body, Encoding.UTF8, leaveOpen: true))
        {
            payload.Body = await reader.ReadToEndAsync();
            Request.Body.Position = 0;
        }

        return payload;
    }
}
