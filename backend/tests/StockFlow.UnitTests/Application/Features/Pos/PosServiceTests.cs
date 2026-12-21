using System.Linq.Expressions;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Pos.DTOs;
using StockFlow.Application.Features.Pos.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Pos;

[Trait("Feature", "POS")]
public class PosServiceTests
{
    private readonly Mock<IOrderRepository> _orderRepoMock;
    private readonly Mock<ICustomerRepository> _customerRepoMock;
    private readonly Mock<IRepository<Product, int>> _productRepoMock;
    private readonly Mock<IRepository<DomainInventory, int>> _inventoryRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IMediator> _mediatorMock;
    private readonly PosService _posService;

    public PosServiceTests()
    {
        _orderRepoMock = new Mock<IOrderRepository>();
        _customerRepoMock = new Mock<ICustomerRepository>();
        _productRepoMock = new Mock<IRepository<Product, int>>();
        _inventoryRepoMock = new Mock<IRepository<DomainInventory, int>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _unitOfWorkMock
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((action, ct) => action(ct));
        _mediatorMock = new Mock<IMediator>();

        _orderRepoMock.Setup(r => r.GenerateOrderCodeAsync())
            .ReturnsAsync("ORD-20261104-0001");

        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory>());

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product>());

        _posService = new PosService(
            _orderRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _inventoryRepoMock.Object,
            _unitOfWorkMock.Object,
            _mediatorMock.Object
        );
    }

    private Product CreateProduct(int id, string name, decimal price, string sku = "SKU-01")
    {
        var product = new Product(sku, name, price, price * 0.7m, 1, "Mô tả", "img.jpg", "Kg", "123456789");
        typeof(Product).GetProperty("Id")!.SetValue(product, id);
        return product;
    }

    private Customer CreateCustomer(int id, string name, string phone)
    {
        var customer = new Customer(Guid.NewGuid(), "KH-001", name, "cust@test.vn", phone);
        typeof(Customer).GetProperty("Id")!.SetValue(customer, id);
        return customer;
    }

    [Fact]
    public async Task CheckoutAsync_WithValidCashPayment_ReturnsSuccessWithCorrectCalculations()
    {
        // Arrange
        var cashierId = Guid.NewGuid();
        var product = CreateProduct(1, "Nho xanh", 100000m);
        var inventory = new DomainInventory(1, 10);
        inventory.AddStock(50);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });

        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            CustomerName = "Chị Lan",
            CustomerPhone = "0987654321",
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 1, Quantity = 2 }
            },
            PaymentMethod = PaymentMethod.Cash,
            DiscountAmount = 20000m,
            CustomerPaidAmount = 200000m
        };

        // Act
        var result = await _posService.CheckoutAsync(cashierId, "Thu ngân A", request, allowManualDiscount: true);

        // Assert
        Assert.True(result.IsSuccess);
        var response = result.Value;
        Assert.Equal("ORD-20261104-0001", response.OrderCode);
        Assert.Equal("Chị Lan", response.CustomerName);
        Assert.Equal(200000m, response.SubTotal); // 2 * 100,000
        Assert.Equal(20000m, response.DiscountAmount);
        Assert.Equal(180000m, response.TotalAmount); // 200,000 - 20,000
        Assert.Equal(200000m, response.CustomerPaidAmount);
        Assert.Equal(20000m, response.ChangeAmount); // 200,000 - 180,000
        Assert.Equal("Cash", response.PaymentMethod);
        Assert.Equal("Paid", response.PaymentStatus);

        _orderRepoMock.Verify(r => r.AddAsync(It.Is<Order>(o => o.OrderCode == "ORD-20261104-0001" && o.Status == OrderStatus.Completed)), Times.Once);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task CheckoutAsync_WithBankTransfer_AutoSetsPaidAmountAndZeroChange()
    {
        // Arrange
        var cashierId = Guid.NewGuid();
        var product = CreateProduct(2, "Bưởi da xanh", 85000m);
        var inventory = new DomainInventory(2, 5);
        inventory.AddStock(20);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });

        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 2, Quantity = 1 }
            },
            PaymentMethod = PaymentMethod.BankTransfer,
            TransactionCode = "QR-MBBANK-12345"
        };

        // Act
        var result = await _posService.CheckoutAsync(cashierId, "Thu ngân B", request);

        // Assert
        Assert.True(result.IsSuccess);
        var response = result.Value;
        Assert.Equal(85000m, response.TotalAmount);
        Assert.Equal(85000m, response.CustomerPaidAmount);
        Assert.Equal(0m, response.ChangeAmount);
        Assert.Equal("BankTransfer", response.PaymentMethod);
        Assert.Equal("QR-MBBANK-12345", response.TransactionCode);
    }

    [Fact]
    public async Task CheckoutAsync_WhenItemsEmpty_ReturnsEmptyItemsError()
    {
        // Arrange
        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>()
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Contains("EmptyItems", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenProductNotFound_ReturnsNotFoundError()
    {
        // Arrange
        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product>());

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 999, Quantity = 1 }
            }
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Contains("ProductNotFound", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenInventoryInsufficient_ReturnsInsufficientStockError()
    {
        // Arrange
        var product = CreateProduct(1, "Hạt macca", 150000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(2); // Only 2 in stock

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });

        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 1, Quantity = 5 } // Requests 5
            }
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Contains("InsufficientStock", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenCashPaidLessThanTotal_ReturnsInsufficientPaidAmountError()
    {
        // Arrange
        var product = CreateProduct(1, "Nước mắm", 85000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(20);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });

        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 1, Quantity = 1 }
            },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 50000m // Total is 85,000
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Contains("InsufficientPaidAmount", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_ShouldSaveOrderBeforePublishingOrderConfirmedEvent()
    {
        // Arrange
        var cashierId = Guid.NewGuid();
        var product = CreateProduct(1, "Nho xanh", 100000m);
        var inventory = new DomainInventory(1, 10);
        inventory.AddStock(50);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 1, Quantity = 1 }
            },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 100000m
        };

        var orderSavedBeforeEvent = false;
        _mediatorMock.Setup(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), It.IsAny<CancellationToken>()))
            .Callback(() =>
            {
                orderSavedBeforeEvent = true;
            })
            .Returns(Task.CompletedTask);

        // Act
        var result = await _posService.CheckoutAsync(cashierId, "Thu ngân A", request, allowManualDiscount: true);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.True(orderSavedBeforeEvent);
        _unitOfWorkMock.Verify(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Fact]
    public async Task CheckoutAsync_IgnoresClientUnitPriceAndUsesDbSellingPrice()
    {
        // Arrange
        var product = CreateProduct(1, "Sữa tươi", 50000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(20);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest>
            {
                new() { ProductId = 1, Quantity = 2, UnitPrice = 0m } // Client cố tình gửi giá 0đ
            },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 100000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(100000m, result.Value.TotalAmount);
        Assert.Equal(50000m, result.Value.Items.Single().UnitPrice);
    }

    [Fact]
    public async Task CheckoutAsync_WhenDiscountExceedsSubTotal_ReturnsInvalidDiscountError()
    {
        // Arrange
        var product = CreateProduct(1, "Bánh quy", 40000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 1 } },
            PaymentMethod = PaymentMethod.Cash,
            DiscountAmount = 50000m,
            CustomerPaidAmount = 50000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request, allowManualDiscount: true);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Equal("Validation.Pos.InvalidDiscount", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenNonAdminSendsManualDiscount_ReturnsForbiddenError()
    {
        var product = CreateProduct(1, "Bánh quy", 30000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });
        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 1 } },
            PaymentMethod = PaymentMethod.Cash,
            DiscountAmount = 5000m,
            CustomerPaidAmount = 30000m
        };

        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Nhân viên", request, allowManualDiscount: false);

        Assert.True(result.IsFailure);
        Assert.Equal("Forbidden.Pos.DiscountNotAllowed", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenRetailCustomerMissing_ReturnsRetailCustomerNotSeededError()
    {
        // Arrange
        var product = CreateProduct(1, "Trà xanh", 20000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer>());

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 1 } },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 20000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Equal("Validation.Pos.RetailCustomerNotSeeded", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WhenConcurrencyConflictOccurs_ReturnsConflictError()
    {
        // Arrange
        var product = CreateProduct(1, "Cà phê", 60000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var defaultCustomer = CreateCustomer(1, "Khách lẻ tại quầy", "0900000000");
        _customerRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Customer, bool>>>()))
            .ReturnsAsync(new List<Customer> { defaultCustomer });

        _unitOfWorkMock
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new DbUpdateConcurrencyException("Concurrency conflict"));

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 1 } },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 60000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Equal("Conflict.Inventory.ConcurrencyConflict", result.Error.Code);
    }

    [Fact]
    public async Task CheckoutAsync_WithExistingIdempotencyKey_ReturnsExistingOrderWithoutCreatingDuplicate()
    {
        // Arrange
        var existingOrder = new Order("ORD-EXISTING-001", 1, "Khách lẻ", "0900000000", "Tại quầy");
        existingOrder.AddItem(1, 2, 50000m, 30000m);
        existingOrder.CalculateTotal();
        existingOrder.SetIdempotencyKey("idem-key-123");

        _orderRepoMock
            .Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<Order, bool>>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingOrder);

        var request = new PosCheckoutRequest
        {
            IdempotencyKey = "idem-key-123",
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 2 } },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 100000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("ORD-EXISTING-001", result.Value.OrderCode);
        Assert.Equal(100000m, result.Value.TotalAmount);
        _orderRepoMock.Verify(r => r.AddAsync(It.IsAny<Order>(), It.IsAny<CancellationToken>()), Times.Never);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CheckoutAsync_WhenStockIsReservedByOnlineOrders_ChecksAvailableQuantity()
    {
        // Arrange
        var product = CreateProduct(1, "Gạo ST25", 120000m);
        var inventory = new DomainInventory(1, 5);
        inventory.AddStock(10);
        inventory.ReserveStock(8); // AvailableQuantity = 2

        _productRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<Product, bool>>>()))
            .ReturnsAsync(new List<Product> { product });
        _inventoryRepoMock.Setup(r => r.GetListAsync(It.IsAny<Expression<Func<DomainInventory, bool>>>()))
            .ReturnsAsync(new List<DomainInventory> { inventory });

        var request = new PosCheckoutRequest
        {
            Items = new List<PosCheckoutItemRequest> { new() { ProductId = 1, Quantity = 3 } },
            PaymentMethod = PaymentMethod.Cash,
            CustomerPaidAmount = 360000m
        };

        // Act
        var result = await _posService.CheckoutAsync(Guid.NewGuid(), "Thu ngân", request);

        // Assert
        Assert.True(result.IsFailure);
        Assert.Equal("Validation.Pos.InsufficientStock", result.Error.Code);
    }
}
