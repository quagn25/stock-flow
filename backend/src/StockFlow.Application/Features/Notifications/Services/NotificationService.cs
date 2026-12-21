using AutoMapper;

using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Application.Features.Notifications.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.Services;

public class NotificationService : INotificationService
{
    private readonly INotificationRepository _notificationRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public NotificationService(
        INotificationRepository notificationRepository,
        IUnitOfWork unitOfWork,
        IMapper mapper)
    {
        _notificationRepository = notificationRepository;
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<Result<PagedList<NotificationDto>>> GetMyNotificationsAsync(
        Guid userId, NotificationListQuery query, CancellationToken ct = default)
    {
        var paged = await _notificationRepository.GetPagedByUserAsync(userId, query, ct);
        var dtos = _mapper.Map<List<NotificationDto>>(paged.Items);
        return new PagedList<NotificationDto>(dtos, paged.Page, paged.PageSize, paged.TotalCount);
    }

    public async Task<Result<NotificationSummaryDto>> GetMyUnreadCountAsync(
        Guid userId, CancellationToken ct = default)
    {
        var count = await _notificationRepository.CountUnreadByUserAsync(userId, ct);
        return Result.Success(new NotificationSummaryDto { UnreadCount = count });
    }

    public async Task<Result> MarkAsReadAsync(
        Guid userId, long notificationId, CancellationToken ct = default)
    {
        var notification = await _notificationRepository.GetByIdAsync(notificationId, ct);
        if (notification == null || notification.RecipientUserId != userId)
            return Error.NotFound("Notification.NotFound", "Không tìm thấy thông báo.");

        notification.MarkAsRead();
        _notificationRepository.Update(notification);
        await _unitOfWork.SaveChangesAsync(ct);
        return Result.Success();
    }

    public async Task<Result> MarkAllAsReadAsync(Guid userId, CancellationToken ct = default)
    {
        await _notificationRepository.MarkAllAsReadAsync(userId, ct);
        await _unitOfWork.SaveChangesAsync(ct);
        return Result.Success();
    }

    public async Task CreateAsync(
        Guid recipientUserId,
        NotificationType type,
        string title,
        string message,
        string? resourceUrl = null,
        long? relatedEntityId = null,
        CancellationToken ct = default,
        bool saveChanges = true)
    {
        var notification = new Notification(
            recipientUserId, type, title, message, resourceUrl, relatedEntityId);
        await _notificationRepository.AddAsync(notification, ct);
        if (saveChanges)
        {
            await _unitOfWork.SaveChangesAsync(ct);
        }
    }
}