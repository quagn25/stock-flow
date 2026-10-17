using MediatR;
using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Orders.EventHandlers;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Orders;

[Trait("Feature", "Orders")]
public class PaymentCompletedEventHandlerTests
{
    private readonly Mock<IOrderRepository> _orderRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IMediator> _mediatorMock;
    private readonly Mock<ILogger<PaymentCompletedEventHandler>> _loggerMock;
    private readonly PaymentCompletedEventHandler _handler;

    public PaymentCompletedEventHandlerTests()
    {
        _orderRepoMock = new Mock<IOrderRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _mediatorMock = new Mock<IMediator>();
        _loggerMock = new Mock<ILogger<PaymentCompletedEventHandler>>();

        _handler = new PaymentCompletedEventHandler(
            _orderRepoMock.Object,
            _unitOfWorkMock.Object,
            _mediatorMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task Handle_WhenOrderIsPending_ShouldConfirmOrderAndPublishOrderConfirmedEvent()
    {
        // Arrange
        var order = new Order("ORD-001", 1, "Nguyen Van A", "0901234567", "123 Le Loi");
        _orderRepoMock.Setup(r => r.GetByIdWithDetailsAsync(10)).ReturnsAsync(order);

        var adminId = Guid.NewGuid();
        var notification = new PaymentCompletedEvent(10, 1, 500000m, adminId);

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        Assert.Equal(OrderStatus.Confirmed, order.Status);
        _orderRepoMock.Verify(r => r.Update(order), Times.Once);
        _mediatorMock.Verify(m => m.Publish(It.Is<OrderConfirmedEvent>(e => e.Order == order && e.CurrentUserId == adminId), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_WhenOrderNotFound_ShouldDoNothing()
    {
        // Arrange
        _orderRepoMock.Setup(r => r.GetByIdWithDetailsAsync(999)).ReturnsAsync((Order?)null);
        var notification = new PaymentCompletedEvent(999, 1, 100000m);

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        _orderRepoMock.Verify(r => r.Update(It.IsAny<Order>()), Times.Never);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_WhenOrderAlreadyConfirmed_ShouldBeIdempotentWithoutCallingSaveChanges()
    {
        // Arrange
        var order = new Order("ORD-001", 1, "Nguyen Van A", "0901234567", "123 Le Loi");
        order.Confirm(); // Already confirmed
        _orderRepoMock.Setup(r => r.GetByIdWithDetailsAsync(10)).ReturnsAsync(order);

        var notification = new PaymentCompletedEvent(10, 1, 500000m);

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        _orderRepoMock.Verify(r => r.Update(It.IsAny<Order>()), Times.Never);
        _mediatorMock.Verify(m => m.Publish(It.IsAny<OrderConfirmedEvent>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }
}
