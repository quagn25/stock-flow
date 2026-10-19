using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities;

public class Notification : BaseEntity<long>
{
    public Guid RecipientUserId { get; private set; }
    public NotificationType Type { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Message { get; private set; } = string.Empty;
    public string? ResourceUrl { get; private set; }
    public long? RelatedEntityId { get; private set; }
    public bool IsRead { get; private set; } = false;

    private Notification() { }

    public Notification(
        Guid recipientUserId,
        NotificationType type,
        string title,
        string message,
        string? resourceUrl = null,
        long? relatedEntityId = null)
    {
        if (recipientUserId == Guid.Empty)
            throw new ArgumentException("RecipientUserId cannot be empty.", nameof(recipientUserId));
        if (string.IsNullOrWhiteSpace(title))
            throw new ArgumentException("Title is required.", nameof(title));
        if (string.IsNullOrWhiteSpace(message))
            throw new ArgumentException("Message is required.", nameof(message));

        RecipientUserId = recipientUserId;
        Type = type;
        Title = title;
        Message = message;
        ResourceUrl = resourceUrl;
        RelatedEntityId = relatedEntityId;
        IsRead = false;
    }

    public void MarkAsRead()
    {
        IsRead = true;
    }
}