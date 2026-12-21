using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Reviews.Services;

public class ProductReviewService(
    IProductReviewRepository productReviewRepository,
    ICustomerRepository customerRepository,
    IProductRepository productRepository,
    IUnitOfWork unitOfWork) : IProductReviewService
{
    public async Task<Result<ProductReviewsResultDto>> GetProductReviewsAsync(
        int productId,
        CancellationToken cancellationToken = default)
    {
        var product = await productRepository.GetByIdAsync(productId, cancellationToken);
        if (product == null)
        {
            return Error.NotFound("Product.NotFound", "Không tìm thấy sản phẩm.");
        }

        var reviews = await productReviewRepository.GetReviewsByProductIdAsync(productId, onlyApproved: true, cancellationToken);
        var summary = await productReviewRepository.GetRatingSummaryAsync(productId, cancellationToken);

        var reviewDtos = reviews.Select(r => new ProductReviewDto(
            r.Id,
            r.ProductId,
            product.Name,
            r.CustomerId,
            r.Customer?.FullName ?? "Khách hàng",
            r.Rating,
            r.Comment,
            r.Status,
            r.IsVerifiedPurchase,
            r.CreatedAt
        )).ToList();

        return new ProductReviewsResultDto(summary, reviewDtos);
    }

    public async Task<Result<ProductReviewDto>> CreateReviewAsync(
        int productId,
        Guid userId,
        CreateProductReviewRequest request,
        CancellationToken cancellationToken = default)
    {
        var product = await productRepository.GetByIdAsync(productId, cancellationToken);
        if (product == null)
        {
            return Error.NotFound("Product.NotFound", "Không tìm thấy sản phẩm.");
        }

        var customer = await customerRepository.GetByUserIdAsync(userId);
        if (customer == null)
        {
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng tương ứng với tài khoản.");
        }

        if (request.Rating < 1 || request.Rating > 5)
        {
            return Error.Validation("Review.InvalidRating", "Đánh giá số sao phải từ 1 đến 5 sao.");
        }

        if (string.IsNullOrWhiteSpace(request.Comment))
        {
            return Error.Validation("Review.EmptyComment", "Vui lòng nhập nội dung đánh giá của bạn.");
        }

        if (request.Comment.Trim().Length > 2000)
        {
            return Error.Validation("Review.CommentTooLong", "Nội dung đánh giá không được vượt quá 2000 ký tự.");
        }

        var isVerified = await productReviewRepository.HasCustomerPurchasedProductAsync(customer.Id, productId, cancellationToken);

        // Auto approve review so users see their review right away; Admin can moderate or reject later.
        var review = new ProductReview(
            productId: productId,
            customerId: customer.Id,
            rating: request.Rating,
            comment: request.Comment,
            isVerifiedPurchase: isVerified,
            status: ReviewStatus.Approved
        );

        await productReviewRepository.AddAsync(review, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return new ProductReviewDto(
            review.Id,
            review.ProductId,
            product.Name,
            customer.Id,
            customer.FullName,
            review.Rating,
            review.Comment,
            review.Status,
            review.IsVerifiedPurchase,
            review.CreatedAt
        );
    }

    public async Task<Result<(IReadOnlyList<ProductReviewDto> Items, int TotalCount)>> GetAdminReviewsAsync(
        AdminReviewQuery query,
        CancellationToken cancellationToken = default)
    {
        var (items, total) = await productReviewRepository.GetAdminReviewsAsync(query, cancellationToken);

        var dtos = items.Select(r => new ProductReviewDto(
            r.Id,
            r.ProductId,
            r.Product?.Name ?? $"Sản phẩm #{r.ProductId}",
            r.CustomerId,
            r.Customer?.FullName ?? $"Khách hàng #{r.CustomerId}",
            r.Rating,
            r.Comment,
            r.Status,
            r.IsVerifiedPurchase,
            r.CreatedAt
        )).ToList();

        return (dtos, total);
    }

    public async Task<Result> UpdateReviewStatusAsync(
        int id,
        ReviewStatus status,
        CancellationToken cancellationToken = default)
    {
        var review = await productReviewRepository.GetByIdAsync(id, cancellationToken);
        if (review == null)
        {
            return Error.NotFound("Review.NotFound", "Không tìm thấy đánh giá cần cập nhật.");
        }

        if (status == ReviewStatus.Approved)
        {
            review.Approve();
        }
        else if (status == ReviewStatus.Rejected)
        {
            review.Reject();
        }
        else
        {
            return Error.Validation("Review.InvalidStatus", "Trạng thái duyệt đánh giá không hợp lệ.");
        }

        productReviewRepository.Update(review);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> DeleteReviewAsync(int id, CancellationToken cancellationToken = default)
    {
        var review = await productReviewRepository.GetByIdAsync(id, cancellationToken);
        if (review == null)
        {
            return Error.NotFound("Review.NotFound", "Không tìm thấy đánh giá cần xóa.");
        }

        productReviewRepository.Remove(review);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
