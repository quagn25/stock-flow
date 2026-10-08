using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Products.Repositories;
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
    private readonly Mock<IRepository<InventoryTransaction, long>> _inventoryTransactionRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly OrderService _orderService;

    public OrderServiceTests()
    {
        _orderRepoMock = new Mock<IOrderRepository>();
        _customerRepoMock = new Mock<ICustomerRepository>();
        _productRepoMock = new Mock<IProductRepository>();
        _inventoryRepoMock = new Mock<IRepository<DomainInventory, int>>();
        _inventoryTransactionRepoMock = new Mock<IRepository<InventoryTransaction, long>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();

        _orderService = new OrderService(
            _orderRepoMock.Object,
            _customerRepoMock.Object,
            _productRepoMock.Object,
            _inventoryRepoMock.Object,
            _inventoryTransactionRepoMock.Object,
            _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task CreateOrderAsync_ValidRequest_CalculatesTotalCorrectly()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-001", "Test", "test@test.com", "123");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        var address = new CustomerAddress(customer.Id, "Receiver", "12345", "Street", "Ward", "Dist", "Prov", true);
        
        // We use reflection or just add it to list
        var property = typeof(Customer).GetProperty("CustomerAddresses");
        if (property != null)
        {
            var addresses = new List<CustomerAddress> { address };
            property.SetValue(customer, addresses);
        }
        else
        {
            customer.CustomerAddresses.Add(address);
        }

        _customerRepoMock.Setup(repo => repo.GetByUserIdWithAddressesAsync(userId))
            .ReturnsAsync(customer);

        var product = new Product("SKU1", "Product 1", 100, 50, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        _productRepoMock.Setup(repo => repo.GetByIdAsync(1, default))
            .ReturnsAsync(product);

        _orderRepoMock.Setup(repo => repo.GenerateOrderCodeAsync())
            .ReturnsAsync("ORD-20230101-0001");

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
        Assert.Equal(200, result.Value.TotalAmount); // 100 * 2
        Assert.Equal("ORD-20230101-0001", result.Value.OrderCode);
        
        _orderRepoMock.Verify(repo => repo.AddAsync(It.IsAny<Order>(), default), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once);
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
    public async Task UpdateOrderStatusAsync_ValidTransition_ReturnsSuccess()
    {
        // Arrange
        var order = new Order("ORD-1", 1, "R", "P", "A");
        _orderRepoMock.Setup(repo => repo.GetByIdWithDetailsAsync(1))
            .ReturnsAsync(order);
        _inventoryRepoMock.Setup(repo => repo.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<System.Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync(new List<DomainInventory>());

        // Act
        var result = await _orderService.UpdateOrderStatusAsync(1, OrderStatus.Confirmed, Guid.NewGuid());

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(OrderStatus.Confirmed, order.Status);
        _orderRepoMock.Verify(repo => repo.Update(order), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once);
    }
}
