using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Dashboard.DTOs;

namespace StockFlow.Application.Features.Dashboard.Services;

public interface IDashboardService
{
    Task<Result<DashboardMetricsDto>> GetAdminMetricsAsync(string? period = null, CancellationToken cancellationToken = default);
    Task<Result<StaffDashboardSummaryDto>> GetStaffSummaryAsync(CancellationToken cancellationToken = default);
}
