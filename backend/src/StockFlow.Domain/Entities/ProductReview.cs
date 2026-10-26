using System;
using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities;

public class ProductReview : BaseEntity<int>
{
    public int ProductId { get; private set; }
    public Product Product { get; private set; } = null!;

    public int CustomerId { get; private set; }
    public Customer Customer { get; private set; } = null!;

    public int Rating { get; private set; }
    public string Comment { get; private set; } = string.Empty;
    public ReviewStatus Status { get; private set; }
    public bool IsVerifiedPurchase { get; private set; }

    private ProductReview() { }

    public ProductReview(
        int productId,
        int customerId,
        int rating,
        string comment,
        bool isVerifiedPurchase = false,
        ReviewStatus status = ReviewStatus.Approved)
    {
        if (productId <= 0)
            throw new ArgumentException("ProductId must be greater than 0.", nameof(productId));

        if (customerId <= 0)
            throw new ArgumentException("CustomerId must be greater than 0.", nameof(customerId));

        if (rating < 1 || rating > 5)
            throw new ArgumentOutOfRangeException(nameof(rating), "Rating must be between 1 and 5.");

        if (string.IsNullOrWhiteSpace(comment))
            throw new ArgumentException("Comment cannot be empty.", nameof(comment));

        ProductId = productId;
        CustomerId = customerId;
        Rating = rating;
        Comment = comment.Trim();
        IsVerifiedPurchase = isVerifiedPurchase;
        Status = status;
    }

    public void Approve()
    {
        Status = ReviewStatus.Approved;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reject()
    {
        Status = ReviewStatus.Rejected;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateReview(int rating, string comment)
    {
        if (rating < 1 || rating > 5)
            throw new ArgumentOutOfRangeException(nameof(rating), "Rating must be between 1 and 5.");

        if (string.IsNullOrWhiteSpace(comment))
            throw new ArgumentException("Comment cannot be empty.", nameof(comment));

        Rating = rating;
        Comment = comment.Trim();
        UpdatedAt = DateTime.UtcNow;
    }
}
