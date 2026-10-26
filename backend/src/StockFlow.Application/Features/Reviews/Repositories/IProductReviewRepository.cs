using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Reviews.Repositories;

public interface IProductReviewRepository : IRepository<ProductReview, int>
{
    Task<IReadOnlyList<ProductReview>> GetReviewsByProductIdAsync(int productId, bool onlyApproved = true, CancellationToken cancellationToken = default);
    Task<(IReadOnlyList<ProductReview> Items, int TotalCount)> GetAdminReviewsAsync(AdminReviewQuery query, CancellationToken cancellationToken = default);
    Task<RatingSummaryDto> GetRatingSummaryAsync(int productId, CancellationToken cancellationToken = default);
    Task<bool> HasCustomerPurchasedProductAsync(int customerId, int productId, CancellationToken cancellationToken = default);
    Task<ProductReview?> GetReviewWithDetailsByIdAsync(int id, CancellationToken cancellationToken = default);
}
