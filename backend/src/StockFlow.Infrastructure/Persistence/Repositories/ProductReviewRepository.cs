using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class ProductReviewRepository : Repository<ProductReview, int>, IProductReviewRepository
{
    public ProductReviewRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<IReadOnlyList<ProductReview>> GetReviewsByProductIdAsync(
        int productId,
        bool onlyApproved = true,
        CancellationToken cancellationToken = default)
    {
        var query = _dbSet
            .Include(r => r.Customer)
            .Where(r => r.ProductId == productId);

        if (onlyApproved)
        {
            query = query.Where(r => r.Status == ReviewStatus.Approved);
        }

        return await query
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<(IReadOnlyList<ProductReview> Items, int TotalCount)> GetAdminReviewsAsync(
        AdminReviewQuery query,
        CancellationToken cancellationToken = default)
    {
        var dbQuery = _dbSet
            .Include(r => r.Product)
            .Include(r => r.Customer)
            .AsQueryable();

        if (query.ProductId.HasValue)
        {
            dbQuery = dbQuery.Where(r => r.ProductId == query.ProductId.Value);
        }

        if (query.Status.HasValue)
        {
            dbQuery = dbQuery.Where(r => r.Status == query.Status.Value);
        }

        if (query.Rating.HasValue)
        {
            dbQuery = dbQuery.Where(r => r.Rating == query.Rating.Value);
        }

        var total = await dbQuery.CountAsync(cancellationToken);

        var items = await dbQuery
            .OrderByDescending(r => r.CreatedAt)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<RatingSummaryDto> GetRatingSummaryAsync(
        int productId,
        CancellationToken cancellationToken = default)
    {
        var approvedReviews = await _dbSet
            .Where(r => r.ProductId == productId && r.Status == ReviewStatus.Approved)
            .Select(r => r.Rating)
            .ToListAsync(cancellationToken);

        if (approvedReviews.Count == 0)
        {
            return new RatingSummaryDto(0, 0, 0, 0, 0, 0, 0);
        }

        var total = approvedReviews.Count;
        var avg = Math.Round(approvedReviews.Average(), 1);
        var s5 = approvedReviews.Count(r => r == 5);
        var s4 = approvedReviews.Count(r => r == 4);
        var s3 = approvedReviews.Count(r => r == 3);
        var s2 = approvedReviews.Count(r => r == 2);
        var s1 = approvedReviews.Count(r => r == 1);

        return new RatingSummaryDto(avg, total, s5, s4, s3, s2, s1);
    }

    public async Task<bool> HasCustomerPurchasedProductAsync(
        int customerId,
        int productId,
        CancellationToken cancellationToken = default)
    {
        return await _context.Orders
            .Where(o => o.CustomerId == customerId && o.Status != OrderStatus.Cancelled)
            .AnyAsync(o => o.OrderItems.Any(oi => oi.ProductId == productId), cancellationToken);
    }

    public async Task<ProductReview?> GetReviewWithDetailsByIdAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(r => r.Product)
            .Include(r => r.Customer)
            .FirstOrDefaultAsync(r => r.Id == id, cancellationToken);
    }
}
