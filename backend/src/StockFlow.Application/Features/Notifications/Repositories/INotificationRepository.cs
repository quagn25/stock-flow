using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Notifications.Repositories;

public interface INotificationRepository : IRepository<Notification, long>
{
    Task<PagedList<Notification>> GetPagedByUserAsync(
        Guid userId, NotificationListQuery query, CancellationToken ct = default);

    Task<int> CountUnreadByUserAsync(
        Guid userId, CancellationToken ct = default);

    Task MarkAllAsReadAsync(
        Guid userId, CancellationToken ct = default);
}