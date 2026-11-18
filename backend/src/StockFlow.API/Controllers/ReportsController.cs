using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Application.Features.Reports.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;
    private readonly IExcelService _excelService;

    public ReportsController(IReportService reportService, IExcelService excelService)
    {
        _reportService = reportService;
        _excelService = excelService;
    }

    [HttpGet("revenue")]
    public async Task<IActionResult> GetRevenue([FromQuery] ReportDateRangeQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetRevenueReportAsync(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("sales-overview")]
    public async Task<IActionResult> GetSalesOverview([FromQuery] ReportDateRangeQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetSalesOverviewAsync(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("top-products")]
    public async Task<IActionResult> GetTopProducts([FromQuery] ReportDateRangeQuery query, [FromQuery] int top = 10, CancellationToken ct = default)
    {
        var result = await _reportService.GetTopProductsAsync(query, top, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("inventory-status")]
    public async Task<IActionResult> GetInventoryStatus(CancellationToken ct)
    {
        var result = await _reportService.GetInventoryReportAsync(ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("purchase-summary")]
    public async Task<IActionResult> GetPurchaseSummary([FromQuery] ReportDateRangeQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetPurchaseSummaryAsync(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("payment-breakdown")]
    public async Task<IActionResult> GetPaymentBreakdown([FromQuery] ReportDateRangeQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetPaymentBreakdownAsync(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("customer-insights")]
    public async Task<IActionResult> GetCustomerInsights([FromQuery] ReportDateRangeQuery query, [FromQuery] int top = 10, CancellationToken ct = default)
    {
        var result = await _reportService.GetCustomerInsightsAsync(query, top, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("xnt-combo")]
    public async Task<IActionResult> GetMonthlyXntCombo(CancellationToken ct)
    {
        var result = await _reportService.GetMonthlyXntComboAsync(ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("category-distribution")]
    public async Task<IActionResult> GetCategoryDistribution(CancellationToken ct)
    {
        var result = await _reportService.GetCategoryDistributionAsync(ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("recent-transactions")]
    public async Task<IActionResult> GetRecentTransactions([FromQuery] int limit = 6, CancellationToken ct = default)
    {
        var result = await _reportService.GetRecentTransactionsAsync(limit, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("xnt-summary")]
    public async Task<IActionResult> GetXntSummary([FromQuery] XntReportQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetXntSummaryReportAsync(query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("xnt-summary/export-excel")]
    public async Task<IActionResult> ExportXntExcel([FromQuery] XntReportQuery query, CancellationToken ct)
    {
        var result = await _reportService.GetXntSummaryReportAsync(query, ct);
        if (!result.IsSuccess)
        {
            return BadRequest(result.Error);
        }

        var bytes = _excelService.ExportXntReportToExcel(result.Value);
        var fileName = $"BaoCao_XNT_{DateTime.Now:yyyyMMdd_HHmmss}.xlsx";
        return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
    }
}
