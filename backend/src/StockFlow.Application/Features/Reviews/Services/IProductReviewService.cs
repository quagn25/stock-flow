using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Reviews.Services;

public interface IProductReviewService
{
    Task<Result<ProductReviewsResultDto>> GetProductReviewsAsync(int productId, CancellationToken cancellationToken = default);
    Task<Result<ProductReviewDto>> CreateReviewAsync(int productId, Guid userId, CreateProductReviewRequest request, CancellationToken cancellationToken = default);
    Task<Result<(IReadOnlyList<ProductReviewDto> Items, int TotalCount)>> GetAdminReviewsAsync(AdminReviewQuery query, CancellationToken cancellationToken = default);
    Task<Result> UpdateReviewStatusAsync(int id, ReviewStatus status, CancellationToken cancellationToken = default);
    Task<Result> DeleteReviewAsync(int id, CancellationToken cancellationToken = default);
}
