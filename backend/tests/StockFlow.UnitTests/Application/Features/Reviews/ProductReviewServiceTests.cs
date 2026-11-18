using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Repositories;
using StockFlow.Application.Features.Reviews.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Reviews;

public class ProductReviewServiceTests
{
    private readonly Mock<IProductReviewRepository> _reviewRepoMock;
    private readonly Mock<ICustomerRepository> _customerRepoMock;
    private readonly Mock<IProductRepository> _productRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly ProductReviewService _service;

    public ProductReviewServiceTests()
    {
        _reviewRepoMock = new Mock<IProductReviewRepository>();
        _customerRepoMock = new Mock<ICustomerRepository>();
        _productRepoMock = new Mock<IProductRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();

        _service = new ProductReviewService(
            _reviewRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task GetProductReviewsAsync_ProductNotFound_ReturnsError()
    {
        _productRepoMock.Setup(r => r.GetByIdAsync(999, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Product?)null);

        var result = await _service.GetProductReviewsAsync(999);

        Assert.False(result.IsSuccess);
        Assert.Contains("Product.NotFound", result.Error.Code);
    }

    [Fact]
    public async Task GetProductReviewsAsync_ValidProduct_ReturnsReviewsAndSummary()
    {
        var product = new Product("SKU-1", "Táo Đỏ", 50000, 30000, 1);
        _productRepoMock.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(product);

        var reviews = new List<ProductReview>
        {
            new ProductReview(1, 10, 5, "Ngon tuyệt vời!", true, ReviewStatus.Approved)
        };

        var summary = new RatingSummaryDto(5.0, 1, 1, 0, 0, 0, 0);

        _reviewRepoMock.Setup(r => r.GetReviewsByProductIdAsync(1, true, It.IsAny<CancellationToken>()))
            .ReturnsAsync(reviews);
        _reviewRepoMock.Setup(r => r.GetRatingSummaryAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(summary);

        var result = await _service.GetProductReviewsAsync(1);

        Assert.True(result.IsSuccess);
        Assert.Single(result.Value.Reviews);
        Assert.Equal(5.0, result.Value.Summary.AverageRating);
    }

    [Fact]
    public async Task CreateReviewAsync_ValidRequest_CreatesReviewSuccessfully()
    {
        var userId = Guid.NewGuid();
        var product = new Product("SKU-1", "Xoài Cát", 60000, 40000, 1);
        var customer = new Customer(userId, "CUST-001", "Nguyễn Văn A", "a@test.com", "0901234567");
        typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(customer, 1);

        _productRepoMock.Setup(r => r.GetByIdAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(product);
        _customerRepoMock.Setup(r => r.GetByUserIdAsync(userId))
            .ReturnsAsync(customer);
        _reviewRepoMock.Setup(r => r.HasCustomerPurchasedProductAsync(customer.Id, 1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var request = new CreateProductReviewRequest(5, "Trái cây rất tươi và thơm ngon!");

        var result = await _service.CreateReviewAsync(1, userId, request);

        Assert.True(result.IsSuccess);
        Assert.Equal(5, result.Value.Rating);
        Assert.True(result.Value.IsVerifiedPurchase);
        _reviewRepoMock.Verify(r => r.AddAsync(It.IsAny<ProductReview>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }
}
