using AutoMapper;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Mappings;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;
using System.Linq.Expressions;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Orders;

[Trait("Feature", "Orders")]
public class OrderServiceTests
{
    private readonly Mock<IOrderRepository> _orderRepoMock;
    private readonly Mock<ICustomerRepository> _customerRepoMock;
    private readonly Mock<IProductRepository> _productRepoMock;
    private readonly Mock<IRepository<DomainInventory, int>> _inventoryRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IMediator> _mediatorMock;
    private readonly Mock<IValidator<CreateOrderRequest>> _validatorMock;
    private readonly IMapper _mapper;
    private readonly OrderService _orderService;

    public OrderServiceTests()
    {
        _orderRepoMock = new Mock<IOrderRepository>();
        _customerRepoMock = new Mock<ICustomerRepository>();
        _productRepoMock = new Mock<IProductRepository>();
        _inventoryRepoMock = new Mock<IRepository<DomainInventory, int>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _mediatorMock = new Mock<IMediator>();
        _validatorMock = new Mock<IValidator<CreateOrderRequest>>();

        var _mapperMock = new Mock<IMapper>();
        _mapperMock.Setup(m => m.Map<OrderDto>(It.IsAny<Order>())).Returns((Order o) => new OrderDto { Id = o.Id, OrderCode = o.OrderCode, TotalAmount = o.TotalAmount });
        _mapper = _mapperMock.Object;

        _validatorMock.Setup(v => v.ValidateAsync(It.IsAny<CreateOrderRequest>(), default))
            .ReturnsAsync(new ValidationResult()); // Valid by default

        _unitOfWorkMock.Setup(u => u.ExecuteInTransactionAsync(
                It.IsAny<Func<CancellationToken, Task<StockFlow.Application.Common.Models.Result<OrderDto>>>>(),
                It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<StockFlow.Application.Common.Models.Result<OrderDto>>>, CancellationToken>(
                (fn, ct) => fn(ct));

        _orderService = new OrderService(
            _orderRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _inventoryRepoMock.Object,
            _unitOfWorkMock.Object,
            _mapper,
            _mediatorMock.Object,
            _validatorMock.Object);
    }

    [Fact]
    public async Task CreateOrderAsync_ValidRequest_CalculatesTotalCorrectly()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-001", "Test", "test@test.com", "123");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        var address = new CustomerAddress(customer.Id, "Receiver", "12345", "Street", "Ward", "Dist", "Prov", true);
        
        customer.CustomerAddresses.Add(address);

        _customerRepoMock.Setup(repo => repo.GetByUserIdWithAddressesAsync(userId))
            .ReturnsAsync(customer);

        var product = new Product("SKU1", "Product 1", 100, 50, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        _productRepoMock.Setup(repo => repo.GetByIdAsync(1, default))
            .ReturnsAsync(product);

        // Inventory check mock
        var inventory = new DomainInventory(1);
        inventory.AddStock(10);
        _inventoryRepoMock.Setup(repo => repo.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        _orderRepoMock.Setup(repo => repo.GenerateOrderCodeAsync())
            .ReturnsAsync("ORD-20230101-0001");

        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(It.IsAny<long>()))
            .ReturnsAsync((long id) => {
                var o = new Order("ORD-20230101-0001", customer.Id, address.RecipientName, address.Phone, address.AddressLine);
                o.AddItem(1, 2, 100);
                o.CalculateTotal();
                o.SetPayment(new Payment(id, PaymentMethod.COD, 200));
                return o;
            });

        var request = new CreateOrderRequest
        {
            CustomerAddressId = address.Id,
            PaymentMethod = PaymentMethod.COD,
            Items = new List<CreateOrderItemRequest>
            {
                new CreateOrderItemRequest { ProductId = 1, Quantity = 2 }
            }
        };

        // Act
        var result = await _orderService.CreateOrderAsync(userId, request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(200, result.Value.TotalAmount);
        Assert.Equal("ORD-20230101-0001", result.Value.OrderCode);
        
        _orderRepoMock.Verify(repo => repo.AddAsync(It.IsAny<Order>(), default), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once); // Should be called only once!
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_InvalidTransition_ReturnsError()
    {
        // Arrange
        var order = new Order("ORD-1", 1, "R", "P", "A");
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(1))
            .ReturnsAsync(order);

        // Act - Cannot ship a pending order directly
        var result = await _orderService.UpdateOrderStatusAsync(1, OrderStatus.Shipped, Guid.NewGuid());

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Order.InvalidTransition", result.Error.Code);
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_ValidTransition_ReturnsSuccess_PublishesEvent()
    {
        // Arrange
        var order = new Order("ORD-1", 1, "R", "P", "A");
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(1))
            .ReturnsAsync(order);

        // Act
        var result = await _orderService.UpdateOrderStatusAsync(1, OrderStatus.Confirmed, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(OrderStatus.Confirmed, order.Status);
        _orderRepoMock.Verify(repo => repo.Update(order), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), default), Times.Once);
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_Cancel_PublishesCancelEvent()
    {
        // Arrange
        var order = new Order("ORD-1", 1, "R", "P", "A");
        order.Confirm(); // Confirm first so cancel is valid and has effect
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(1))
            .ReturnsAsync(order);

        // Act
        var result = await _orderService.UpdateOrderStatusAsync(1, OrderStatus.Cancelled, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(OrderStatus.Cancelled, order.Status);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderCancelledEvent>(), default), Times.Once);
    }
    [Fact]
    public async Task UpdateShippingDetailsAsync_WithValidDetails_UpdatesOrderAndReturnsSuccess()
    {
        // Arrange
        var order = new Order("ORD-1", 1, "Nguyễn Văn An", "0901234567", "123 Minh Khai");
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(1))
            .ReturnsAsync(order);

        var request = new UpdateShippingDetailsRequest
        {
            CarrierName = "GHTK",
            TrackingCode = "GHTK123456789",
            EstimatedDeliveryDate = DateTime.UtcNow.AddDays(2),
            ShippingNotes = "Giao giờ hành chính"
        };

        // Act
        var result = await _orderService.UpdateShippingDetailsAsync(1, request, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("GHTK", order.CarrierName);
        Assert.Equal("GHTK123456789", order.TrackingCode);
        Assert.Equal("Giao giờ hành chính", order.ShippingNotes);
        _orderRepoMock.Verify(repo => repo.Update(order), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task UpdateShippingDetailsAsync_WhenOrderNotFound_ReturnsNotFoundError()
    {
        // Arrange
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(999))
            .ReturnsAsync((Order?)null);

        var request = new UpdateShippingDetailsRequest
        {
            CarrierName = "GHN",
            TrackingCode = "GHN999"
        };

        // Act
        var result = await _orderService.UpdateShippingDetailsAsync(999, request, Guid.NewGuid());

        // Assert
        Assert.True(result.IsFailure);
        Assert.Contains("NotFound", result.Error.Code);
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_WhenCancelled_ShouldDecrementCouponUsage_IfCouponApplied()
    {
        // Arrange
        var couponRepoMock = new Mock<IRepository<Coupon, int>>();
        var coupon = new Coupon("DISCOUNT10", DiscountType.Percentage, 10, usageLimit: 5);
        coupon.IncrementUsage(); // TimesUsed = 1

        couponRepoMock.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<Coupon, bool>>>()))
            .ReturnsAsync(coupon);

        var orderServiceWithCoupon = new OrderService(
            _orderRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _inventoryRepoMock.Object,
            _unitOfWorkMock.Object,
            _mapper,
            _mediatorMock.Object,
            _validatorMock.Object,
            couponRepoMock.Object);

        var order = new Order("ORD-TEST-001", 1, "Nguyễn Văn A", "0901234567", "Hà Nội");
        order.CalculateTotal(0, 10000, "DISCOUNT10");

        _orderRepoMock.Setup(r => r.GetByIdWithDetailsAsync(10))
            .ReturnsAsync(order);

        // Act
        var result = await orderServiceWithCoupon.UpdateOrderStatusAsync(10, OrderStatus.Cancelled, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(OrderStatus.Cancelled, order.Status);
        Assert.Equal(0, coupon.TimesUsed);
        couponRepoMock.Verify(r => r.Update(coupon), Times.Once);
    }
}
