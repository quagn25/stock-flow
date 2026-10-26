using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Dashboard.Services;

namespace StockFlow.API.Controllers;

[Route("api/admin/dashboard")]
[ApiController]
[Authorize(Roles = "Admin,Staff")]
public class AdminDashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public AdminDashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    [HttpGet("metrics")]
    public async Task<IActionResult> GetMetrics([FromQuery] string? period, CancellationToken cancellationToken)
    {
        var result = await _dashboardService.GetAdminMetricsAsync(period, cancellationToken);
        
        if (result.IsSuccess)
            return Ok(result.Value);
            
        return BadRequest(result.Error);
    }
}
