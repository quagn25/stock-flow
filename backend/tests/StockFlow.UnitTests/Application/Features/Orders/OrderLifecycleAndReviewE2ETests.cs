using System;
using System.Collections.Generic;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.EventHandlers;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Repositories;
using StockFlow.Application.Features.Reviews.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Orders;

[Trait("Feature", "EndToEndLifecycle")]
public class OrderLifecycleAndReviewE2ETests
{
    private readonly Mock<IOrderRepository> _orderRepoMock = new();
    private readonly Mock<ICustomerRepository> _customerRepoMock = new();
    private readonly Mock<IProductRepository> _productRepoMock = new();
    private readonly Mock<IRepository<DomainInventory, int>> _inventoryRepoMock = new();
    private readonly Mock<IProductReviewRepository> _reviewRepoMock = new();
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<IMediator> _mediatorMock = new();
    private readonly Mock<IValidator<CreateOrderRequest>> _validatorMock = new();
    private readonly Mock<ILogger<PaymentCompletedEventHandler>> _loggerMock = new();
    private readonly IMapper _mapper;

    public OrderLifecycleAndReviewE2ETests()
    {
        var mapperMock = new Mock<IMapper>();
        mapperMock.Setup(m => m.Map<OrderDto>(It.IsAny<Order>()))
            .Returns((Order o) => new OrderDto
            {
                Id = o.Id,
                OrderCode = o.OrderCode,
                TotalAmount = o.TotalAmount,
                Status = o.Status
            });
        _mapper = mapperMock.Object;

        _validatorMock.Setup(v => v.ValidateAsync(It.IsAny<CreateOrderRequest>(), default))
            .ReturnsAsync(new ValidationResult());
    }

    private static void SetEntityId<TId>(object entity, TId id)
    {
        var prop = entity.GetType().GetProperty("Id", BindingFlags.Public | BindingFlags.Instance);
        if (prop != null && prop.CanWrite)
        {
            prop.SetValue(entity, id);
        }
        else
        {
            var field = entity.GetType().GetField($"<{prop?.Name ?? "Id"}>k__BackingField", BindingFlags.Instance | BindingFlags.NonPublic);
            field?.SetValue(entity, id);
        }
    }

    [Fact]
    public async Task FullCustomerJourney_PlacementToPaymentToReview_ShouldCompleteWithVerifiedBadge()
    {
        // 1. Arrange: Customer and Product setup
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-001", "Nguyễn Văn A", "vana@vegist.vn", "0912345678");
        SetEntityId(customer, 10);

        var product = new Product("SKU-ORGANIC-APPLE", "Táo Hữu Cơ Mộc Châu", 60000m, 35000m, 1);
        SetEntityId(product, 101);

        var inventory = new DomainInventory(product.Id, 10);
        inventory.AddStock(100);
        SetEntityId(inventory, 501);

        _customerRepoMock.Setup(c => c.GetByUserIdAsync(userId)).ReturnsAsync(customer);
        _customerRepoMock.Setup(c => c.GetByIdAsync(customer.Id, It.IsAny<CancellationToken>())).ReturnsAsync(customer);
        _productRepoMock.Setup(p => p.GetByIdAsync(product.Id, It.IsAny<CancellationToken>())).ReturnsAsync(product);

        // 2. Act Step 1: Simulate Order placement
        var order = new Order("SF-20261026-0001", customer.Id, customer.FullName, customer.PhoneNumber, "123 Nông Trại Xanh, Đà Lạt");
        SetEntityId(order, 1001);
        order.AddItem(product.Id, 2, product.SellingPrice);
        order.CalculateTotal();

        _orderRepoMock.Setup(r => r.GetByIdWithDetailsAsync(order.Id)).ReturnsAsync(order);

        // Verify initial state
        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.Equal(120000m, order.TotalAmount);

        // 3. Act Step 2: Simulate Payment Confirmation (VietQR / Webhook trigger)
        var paymentHandler = new PaymentCompletedEventHandler(
            _orderRepoMock.Object,
            _unitOfWorkMock.Object,
            _mediatorMock.Object,
            _loggerMock.Object);

        var paymentCompletedEvent = new PaymentCompletedEvent(order.Id, 1, order.TotalAmount, Guid.NewGuid());
        await paymentHandler.Handle(paymentCompletedEvent, CancellationToken.None);

        // Assert Step 2: Order confirmed and event dispatched
        Assert.Equal(OrderStatus.Confirmed, order.Status);
        _orderRepoMock.Verify(r => r.Update(order), Times.Once);
        _mediatorMock.Verify(m => m.Publish(It.Is<OrderConfirmedEvent>(e => e.Order == order), It.IsAny<CancellationToken>()), Times.Once);

        // 4. Act Step 3: Customer receives product and writes a 5-star review
        _reviewRepoMock.Setup(r => r.HasCustomerPurchasedProductAsync(customer.Id, product.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true); // Customer verified because order was confirmed

        var reviewService = new ProductReviewService(
            _reviewRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _unitOfWorkMock.Object);

        var reviewRequest = new CreateProductReviewRequest(
            Rating: 5,
            Comment: "Táo rất tươi giòn và ngọt đậm vị tự nhiên, đóng gói bảo ôn giao đúng 2 giờ!"
        );

        var reviewResult = await reviewService.CreateReviewAsync(product.Id, userId, reviewRequest);

        // Assert Step 3: Review created successfully with Verified Purchase badge
        Assert.True(reviewResult.IsSuccess);
        Assert.Equal(5, reviewResult.Value.Rating);
        Assert.True(reviewResult.Value.IsVerifiedPurchase);
        Assert.Equal(ReviewStatus.Approved, reviewResult.Value.Status);
        Assert.Equal("Táo Hữu Cơ Mộc Châu", reviewResult.Value.ProductName);
        Assert.Equal("Nguyễn Văn A", reviewResult.Value.CustomerName);

        _reviewRepoMock.Verify(r => r.AddAsync(It.Is<ProductReview>(pr =>
            pr.ProductId == product.Id &&
            pr.CustomerId == customer.Id &&
            pr.Rating == 5 &&
            pr.IsVerifiedPurchase == true &&
            pr.Status == ReviewStatus.Approved), It.IsAny<CancellationToken>()), Times.Once);

        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task CustomerReview_WhenNotPurchased_ReviewCreatedWithoutVerifiedBadge()
    {
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-002", "Trần Thị B", "thib@vegist.vn", "0987654321");
        SetEntityId(customer, 20);

        var product = new Product("SKU-ORGANIC-CARROT", "Cà Rốt Baby Đà Lạt", 45000m, 25000m, 1);
        SetEntityId(product, 202);

        _customerRepoMock.Setup(c => c.GetByUserIdAsync(userId)).ReturnsAsync(customer);
        _productRepoMock.Setup(p => p.GetByIdAsync(product.Id, It.IsAny<CancellationToken>())).ReturnsAsync(product);

        // Has not purchased this item
        _reviewRepoMock.Setup(r => r.HasCustomerPurchasedProductAsync(customer.Id, product.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var reviewService = new ProductReviewService(
            _reviewRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _unitOfWorkMock.Object);

        var reviewRequest = new CreateProductReviewRequest(
            Rating: 4,
            Comment: "Nhìn hình ảnh đẹp mắt, mong shop sớm mở thêm chi nhánh tại Ba Đình."
        );

        var result = await reviewService.CreateReviewAsync(product.Id, userId, reviewRequest);

        Assert.True(result.IsSuccess);
        Assert.Equal(4, result.Value.Rating);
        Assert.False(result.Value.IsVerifiedPurchase);
    }
}
