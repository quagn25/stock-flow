using AutoMapper;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Mappings;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Mappings;

public class OrderProfileTests
{
    private readonly IMapper _mapper;

    public OrderProfileTests()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddAutoMapper(cfg => cfg.AddMaps(typeof(OrderProfile).Assembly));
        var sp = services.BuildServiceProvider();
        _mapper = sp.GetRequiredService<IMapper>();
    }

    [Fact]
    public void Map_Order_WithPayment_MapsPaymentCorrectly()
    {
        // Arrange
        var customer = new Customer(Guid.NewGuid(), "CUST-001", "John Doe", "john@example.com", "0123456789");
        var order = new Order("ORD-001", 1, "John Doe", "0123456789", "123 Street");
        typeof(Order).GetProperty("Customer")?.SetValue(order, customer);

        var payment = new Payment(order.Id, PaymentMethod.COD, 250000m);
        order.SetPayment(payment);

        // Act
        var dto = _mapper.Map<OrderDto>(order);

        // Assert
        Assert.NotNull(dto);
        Assert.NotNull(dto.Payment);
        Assert.Equal(PaymentMethod.COD, dto.Payment.Method);
        Assert.Equal(PaymentStatus.Pending, dto.Payment.Status);
        Assert.Equal(250000m, dto.Payment.Amount);
    }

    [Fact]
    public void Map_Order_WithoutCustomer_DoesNotThrow()
    {
        // Arrange
        var order = new Order("ORD-002", 1, "Jane Doe", "0987654321", "456 Street");

        // Act
        var dto = _mapper.Map<OrderDto>(order);

        // Assert
        Assert.NotNull(dto);
        Assert.Equal(string.Empty, dto.CustomerName);
    }
}
