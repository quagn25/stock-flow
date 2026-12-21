using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.Services;

public interface INotificationService
{
    Task<Result<PagedList<NotificationDto>>> GetMyNotificationsAsync(
        Guid userId, NotificationListQuery query, CancellationToken ct = default);

    Task<Result<NotificationSummaryDto>> GetMyUnreadCountAsync(
        Guid userId, CancellationToken ct = default);

    Task<Result> MarkAsReadAsync(Guid userId, long notificationId, CancellationToken ct = default);
    Task<Result> MarkAllAsReadAsync(Guid userId, CancellationToken ct = default);

    Task CreateAsync(
        Guid recipientUserId,
        NotificationType type,
        string title,
        string message,
        string? resourceUrl = null,
        long? relatedEntityId = null,
        CancellationToken ct = default,
        bool saveChanges = true);
}