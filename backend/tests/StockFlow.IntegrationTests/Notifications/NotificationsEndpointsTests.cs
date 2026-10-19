using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;
using StockFlow.IntegrationTests.Auth;
using Xunit;

namespace StockFlow.IntegrationTests.Notifications;

[Trait("Feature", "Notifications")]
public class NotificationsEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;
    private readonly CustomWebApplicationFactory _factory;

    public NotificationsEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetMyNotifications_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/notifications");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<PagedList<NotificationDto>>();
        Assert.NotNull(result);
        Assert.NotNull(result.Items);
    }

    [Fact]
    public async Task GetUnreadCount_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/notifications/unread-count");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<NotificationSummaryDto>();
        Assert.NotNull(result);
        Assert.True(result.UnreadCount >= 0);
    }

    [Fact]
    public async Task MarkAsRead_ExistingNotification_Returns204NoContent()
    {
        var testUserId = Guid.Parse(FakeAuthHandler.DefaultUserId);
        long notifId;

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var notif = new Notification(testUserId, NotificationType.OrderConfirmed, "Test Title", "Test Message");
            db.Notifications.Add(notif);
            await db.SaveChangesAsync();
            notifId = notif.Id;
        }

        var response = await _client.PatchAsync($"/api/notifications/{notifId}/read", null);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var updated = await db.Notifications.FindAsync(notifId);
            Assert.NotNull(updated);
            Assert.True(updated.IsRead);
        }
    }

    [Fact]
    public async Task MarkAllAsRead_Returns204NoContent()
    {
        var testUserId = Guid.Parse(FakeAuthHandler.DefaultUserId);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var notif1 = new Notification(testUserId, NotificationType.OrderShipped, "Ship 1", "Message 1");
            var notif2 = new Notification(testUserId, NotificationType.OrderCompleted, "Complete 2", "Message 2");
            db.Notifications.AddRange(notif1, notif2);
            await db.SaveChangesAsync();
        }

        var response = await _client.PatchAsync("/api/notifications/read-all", null);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var unreadCountResponse = await _client.GetAsync("/api/notifications/unread-count");
        var unreadCount = await unreadCountResponse.Content.ReadFromJsonAsync<NotificationSummaryDto>();
        Assert.NotNull(unreadCount);
        Assert.Equal(0, unreadCount.UnreadCount);
    }
}
