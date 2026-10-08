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
}
