using System;
using System.Collections.Generic;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Reviews.DTOs;

public record ProductReviewDto(
    int Id,
    int ProductId,
    string ProductName,
    int CustomerId,
    string CustomerName,
    int Rating,
    string Comment,
    ReviewStatus Status,
    bool IsVerifiedPurchase,
    DateTime CreatedAt
);

public record RatingSummaryDto(
    double AverageRating,
    int TotalReviews,
    int Star5,
    int Star4,
    int Star3,
    int Star2,
    int Star1
);

public record ProductReviewsResultDto(
    RatingSummaryDto Summary,
    IReadOnlyList<ProductReviewDto> Reviews
);

public record CreateProductReviewRequest(
    int Rating,
    string Comment
);

public record UpdateReviewStatusRequest(
    ReviewStatus Status
);

public class AdminReviewQuery
{
    public int? ProductId { get; set; }
    public ReviewStatus? Status { get; set; }
    public int? Rating { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
