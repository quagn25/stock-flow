using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.DTOs;

public class NotificationDto
{
    public long Id { get; set; }
    public NotificationType Type { get; set; }
    public string TypeLabel { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? ResourceUrl { get; set; }
    public long? RelatedEntityId { get; set; }
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
}