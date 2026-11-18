using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Auth.Events;
using StockFlow.Application.Features.Customers.EventHandlers;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.UnitTests.Application.Features.Customers;

public class UserRegisteredEventHandlerTests
{
    private readonly Mock<ICustomerRepository> _customerRepositoryMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<ILogger<UserRegisteredEventHandler>> _loggerMock;
    private readonly UserRegisteredEventHandler _handler;

    public UserRegisteredEventHandlerTests()
    {
        _customerRepositoryMock = new Mock<ICustomerRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _loggerMock = new Mock<ILogger<UserRegisteredEventHandler>>();

        _handler = new UserRegisteredEventHandler(
            _customerRepositoryMock.Object,
            _unitOfWorkMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task Handle_ShouldCreateCustomer_WhenRoleIsCustomerAndNotExists()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var notification = new UserRegisteredEvent(userId, "test@example.com", "Nguyễn Văn A", "0912345678", "Customer");

        _customerRepositoryMock.Setup(x => x.ExistsByUserIdAsync(userId))
            .ReturnsAsync(false);

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        _customerRepositoryMock.Verify(x => x.AddAsync(
            It.Is<Customer>(c => c.UserId == userId && c.Email == notification.Email && c.FullName == notification.FullName && c.PhoneNumber == notification.PhoneNumber),
            It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(x => x.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_ShouldDoNothing_WhenRoleIsNotCustomer()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var notification = new UserRegisteredEvent(userId, "admin@example.com", "Admin User", null, "Admin");

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        _customerRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Customer>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(x => x.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_ShouldDoNothing_WhenCustomerAlreadyExists()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var notification = new UserRegisteredEvent(userId, "test@example.com", "Nguyễn Văn A", null, "Customer");

        _customerRepositoryMock.Setup(x => x.ExistsByUserIdAsync(userId))
            .ReturnsAsync(true);

        // Act
        await _handler.Handle(notification, CancellationToken.None);

        // Assert
        _customerRepositoryMock.Verify(x => x.AddAsync(It.IsAny<Customer>(), It.IsAny<CancellationToken>()), Times.Never);
        _unitOfWorkMock.Verify(x => x.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }
}
