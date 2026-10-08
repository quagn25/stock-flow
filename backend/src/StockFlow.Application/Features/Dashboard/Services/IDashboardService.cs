using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Dashboard.DTOs;

namespace StockFlow.Application.Features.Dashboard.Services;

public interface IDashboardService
{
    Task<Result<DashboardMetricsDto>> GetAdminMetricsAsync(CancellationToken cancellationToken = default);
}
