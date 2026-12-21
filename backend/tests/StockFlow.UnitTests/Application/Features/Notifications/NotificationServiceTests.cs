using AutoMapper;
using Moq;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Inventory.Events;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Application.Features.Notifications.EventHandlers;
using StockFlow.Application.Features.Notifications.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Application.Features.PurchaseOrders.Events;
using StockFlow.Application.Mappings;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Notifications;

public class NotificationServiceTests
{
    private readonly Mock<INotificationRepository> _notificationRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IMapper> _mapperMock;
    private readonly NotificationService _service;

    public NotificationServiceTests()
    {
        _notificationRepoMock = new Mock<INotificationRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _mapperMock = new Mock<IMapper>();

        _service = new NotificationService(_notificationRepoMock.Object, _unitOfWorkMock.Object, _mapperMock.Object);
    }

    [Fact]
    public async Task GetMyNotificationsAsync_ReturnsPagedList()
    {
        var userId = Guid.NewGuid();
        var query = new NotificationListQuery { PageNumber = 1, PageSize = 10 };
        var notifications = new List<Notification>
        {
            new(userId, NotificationType.OrderConfirmed, "Title 1", "Msg 1")
        };
        var pagedList = new PagedList<Notification>(notifications, 1, 10, 1);

        _notificationRepoMock.Setup(r => r.GetPagedByUserAsync(userId, query, It.IsAny<CancellationToken>()))
            .ReturnsAsync(pagedList);

        _mapperMock.Setup(m => m.Map<List<NotificationDto>>(notifications))
            .Returns(new List<NotificationDto>
            {
                new() { Title = "Title 1", TypeLabel = "Đơn hàng xác nhận" }
            });

        var result = await _service.GetMyNotificationsAsync(userId, query);

        Assert.True(result.IsSuccess);
        Assert.Single(result.Value.Items);
        Assert.Equal("Title 1", result.Value.Items.First().Title);
        Assert.Equal("Đơn hàng xác nhận", result.Value.Items.First().TypeLabel);
    }

    [Fact]
    public async Task GetMyUnreadCountAsync_ReturnsCount()
    {
        var userId = Guid.NewGuid();
        _notificationRepoMock.Setup(r => r.CountUnreadByUserAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(5);

        var result = await _service.GetMyUnreadCountAsync(userId);

        Assert.True(result.IsSuccess);
        Assert.Equal(5, result.Value.UnreadCount);
    }

    [Fact]
    public async Task MarkAsReadAsync_WhenFoundAndMatchesUser_MarksReadAndSucceeds()
    {
        var userId = Guid.NewGuid();
        var notification = new Notification(userId, NotificationType.OrderConfirmed, "Title", "Msg");
        _notificationRepoMock.Setup(r => r.GetByIdAsync(1L, It.IsAny<CancellationToken>()))
            .ReturnsAsync(notification);

        var result = await _service.MarkAsReadAsync(userId, 1L);

        Assert.True(result.IsSuccess);
        Assert.True(notification.IsRead);
        _notificationRepoMock.Verify(r => r.Update(notification), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task MarkAsReadAsync_WhenNotFound_ReturnsNotFound()
    {
        var userId = Guid.NewGuid();
        _notificationRepoMock.Setup(r => r.GetByIdAsync(999L, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Notification?)null);

        var result = await _service.MarkAsReadAsync(userId, 999L);

        Assert.True(result.IsFailure);
        Assert.Equal("NotFound.Notification.NotFound", result.Error.Code);
    }

    [Fact]
    public async Task MarkAsReadAsync_WhenBelongsToAnotherUser_ReturnsNotFound()
    {
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var notification = new Notification(otherUserId, NotificationType.OrderConfirmed, "Title", "Msg");
        _notificationRepoMock.Setup(r => r.GetByIdAsync(1L, It.IsAny<CancellationToken>()))
            .ReturnsAsync(notification);

        var result = await _service.MarkAsReadAsync(userId, 1L);

        Assert.True(result.IsFailure);
        Assert.Equal("NotFound.Notification.NotFound", result.Error.Code);
        Assert.False(notification.IsRead);
    }

    [Fact]
    public async Task MarkAllAsReadAsync_CallsRepositoryAndSucceeds()
    {
        var userId = Guid.NewGuid();
        var result = await _service.MarkAllAsReadAsync(userId);

        Assert.True(result.IsSuccess);
        _notificationRepoMock.Verify(r => r.MarkAllAsReadAsync(userId, It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateAsync_AddsNotificationAndSaves()
    {
        var userId = Guid.NewGuid();
        await _service.CreateAsync(userId, NotificationType.OrderConfirmed, "T", "M", "/orders/1", 1L);

        _notificationRepoMock.Verify(r => r.AddAsync(It.Is<Notification>(n =>
            n.RecipientUserId == userId &&
            n.Type == NotificationType.OrderConfirmed &&
            n.Title == "T" &&
            n.Message == "M" &&
            n.ResourceUrl == "/orders/1" &&
            n.RelatedEntityId == 1L), It.IsAny<CancellationToken>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task LowStockAlertNotificationHandler_NotifiesAdminAndStaff()
    {
        var notifServiceMock = new Mock<INotificationService>();
        var identityServiceMock = new Mock<IIdentityService>();

        var adminId = Guid.NewGuid();
        var staffId = Guid.NewGuid();

        identityServiceMock.Setup(i => i.GetUserIdsInRoleAsync("Admin"))
            .ReturnsAsync(new List<Guid> { adminId });
        identityServiceMock.Setup(i => i.GetUserIdsInRoleAsync("Staff"))
            .ReturnsAsync(new List<Guid> { staffId });

        var handler = new LowStockAlertNotificationHandler(notifServiceMock.Object, identityServiceMock.Object);
        var alertEvent = new LowStockAlertEvent(10, "Cà phê sữa", 2, 5);

        await handler.Handle(alertEvent, CancellationToken.None);

        notifServiceMock.Verify(s => s.CreateAsync(
            adminId,
            NotificationType.LowStockAlert,
            It.IsAny<string>(),
            It.IsAny<string>(),
            "/admin/inventory",
            10L,
            It.IsAny<CancellationToken>(),
            false), Times.Once);

        notifServiceMock.Verify(s => s.CreateAsync(
            staffId,
            NotificationType.LowStockAlert,
            It.IsAny<string>(),
            It.IsAny<string>(),
            "/admin/inventory",
            10L,
            It.IsAny<CancellationToken>(),
            false), Times.Once);
    }
}
