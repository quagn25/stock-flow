using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Customers.Services;
using StockFlow.Domain.Entities;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Customers;

[Trait("Feature", "Customers")]
public class CustomerServiceTests
{
    private readonly Mock<ICustomerRepository> _customerRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly CustomerService _customerService;

    public CustomerServiceTests()
    {
        _customerRepoMock = new Mock<ICustomerRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _customerService = new CustomerService(_customerRepoMock.Object, _unitOfWorkMock.Object);
    }

    [Fact]
    public async Task CreateAddressAsync_FirstAddress_SetsAsDefault()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-001", "Test", "test@test.com", "123");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        
        _customerRepoMock.Setup(repo => repo.GetByUserIdWithAddressesAsync(userId))
            .ReturnsAsync(customer);

        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "R",
            Phone = "P",
            AddressLine = "A",
            Ward = "W",
            District = "D",
            Province = "P",
            IsDefault = false // Requested not default, but it's the first
        };

        // Act
        var result = await _customerService.CreateAddressAsync(userId, request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.True(result.Value.IsDefault);
        Assert.Single(customer.CustomerAddresses);
        
        _customerRepoMock.Verify(repo => repo.Update(customer), Times.Once);
        _unitOfWorkMock.Verify(uow => uow.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task DeleteAddress_WasDefault_SetsAnotherAsDefault()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "CUST-001", "Test", "test@test.com", "123");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        
        var address1 = new CustomerAddress(customer.Id, "R1", "P1", "A1", "W", "D", "P", true);
        var address2 = new CustomerAddress(customer.Id, "R2", "P2", "A2", "W", "D", "P", false);
        
        // Force Id for testing
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(address1, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(address2, 2);

        customer.CustomerAddresses.Add(address1);
        customer.CustomerAddresses.Add(address2);
        
        _customerRepoMock.Setup(repo => repo.GetByUserIdWithAddressesAsync(userId))
            .ReturnsAsync(customer);

        // Act
        var result = await _customerService.DeleteAddressAsync(userId, 1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Single(customer.CustomerAddresses);
        Assert.True(customer.CustomerAddresses.First().IsDefault); // address2 should become default
    }

    [Fact]
    public async Task GetCustomersAsync_WhenCalled_ReturnsPagedList()
    {
        // Arrange
        var query = new CustomerListQuery { PageNumber = 1, PageSize = 10, SearchTerm = "test" };
        var customers = new List<CustomerSummaryDto>
        {
            new() { Id = 1, FullName = "Customer 1", TotalOrders = 5 }
        };

        _customerRepoMock.Setup(repo => repo.GetPagedCustomersAsync(query))
            .ReturnsAsync((customers, 1));

        // Act
        var result = await _customerService.GetCustomersAsync(query);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(1, result.Value.TotalCount);
        Assert.Single(result.Value.Items);
        Assert.Equal(5, result.Value.Items.First().TotalOrders);
    }

    [Fact]
    public async Task GetCustomerByIdAsync_WhenCustomerExists_ReturnsCustomerSummaryWithTotalOrders()
    {
        // Arrange
        var customer = new Customer(Guid.NewGuid(), "CUST-001", "Customer One", "cust1@test.com", "0909090909");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 10);
        var order1 = new Order("ORD-001", 10, "Customer One", "0909090909", "Address 1");
        var order2 = new Order("ORD-002", 10, "Customer One", "0909090909", "Address 1");
        customer.Orders.Add(order1);
        customer.Orders.Add(order2);

        _customerRepoMock.Setup(repo => repo.GetByIdWithOrdersAsync(10))
            .ReturnsAsync(customer);

        // Act
        var result = await _customerService.GetCustomerByIdAsync(10);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(10, result.Value.Id);
        Assert.Equal("Customer One", result.Value.FullName);
        Assert.Equal(2, result.Value.TotalOrders);
    }
}
