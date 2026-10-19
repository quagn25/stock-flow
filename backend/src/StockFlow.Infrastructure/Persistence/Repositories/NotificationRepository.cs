using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Application.Features.Notifications.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class NotificationRepository
    : Repository<Notification, long>, INotificationRepository
{
    public NotificationRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<PagedList<Notification>> GetPagedByUserAsync(
        Guid userId, NotificationListQuery query, CancellationToken ct = default)
    {
        var queryable = _context.Notifications
            .AsNoTracking()
            .Where(n => n.RecipientUserId == userId);

        if (query.IsRead.HasValue)
            queryable = queryable.Where(n => n.IsRead == query.IsRead.Value);

        var totalCount = await queryable.CountAsync(ct);

        var items = await queryable
            .OrderByDescending(n => n.CreatedAt)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(ct);

        return new PagedList<Notification>(items, query.PageNumber, query.PageSize, totalCount);
    }

    public async Task<int> CountUnreadByUserAsync(Guid userId, CancellationToken ct = default)
    {
        return await _context.Notifications
            .AsNoTracking()
            .CountAsync(n => n.RecipientUserId == userId && !n.IsRead, ct);
    }

    public async Task MarkAllAsReadAsync(Guid userId, CancellationToken ct = default)
    {
        var unreadNotifications = await _context.Notifications
            .Where(n => n.RecipientUserId == userId && !n.IsRead)
            .ToListAsync(ct);

        foreach (var notification in unreadNotifications)
        {
            notification.MarkAsRead();
        }
    }
}