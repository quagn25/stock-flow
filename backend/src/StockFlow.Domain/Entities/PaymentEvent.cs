using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities;

public class PaymentEvent : BaseEntity<long>
{
    public long PaymentId { get; private set; }
    public PaymentEventType EventType { get; private set; }
    public PaymentStatus? PreviousStatus { get; private set; }
    public PaymentStatus NewStatus { get; private set; }
    public decimal Amount { get; private set; }
    public string? ReferenceCode { get; private set; }
    public string Provider { get; private set; } = string.Empty;
    public Guid? PerformedByUserId { get; private set; }
    public DateTime OccurredAt { get; private set; }
    public string? PayloadHash { get; private set; }
    public string? FailureReason { get; private set; }

    public Payment Payment { get; private set; } = null!;

    private PaymentEvent() { }

    public PaymentEvent(
        long paymentId,
        PaymentEventType eventType,
        PaymentStatus? previousStatus,
        PaymentStatus newStatus,
        decimal amount,
        string provider,
        string? referenceCode = null,
        Guid? performedByUserId = null,
        DateTime? occurredAt = null,
        string? payloadHash = null,
        string? failureReason = null)
    {
        if (paymentId < 0) throw new ArgumentException("Invalid PaymentId", nameof(paymentId));
        if (string.IsNullOrWhiteSpace(provider)) throw new ArgumentException("Provider is required", nameof(provider));

        PaymentId = paymentId;
        EventType = eventType;
        PreviousStatus = previousStatus;
        NewStatus = newStatus;
        Amount = amount;
        Provider = provider;
        ReferenceCode = referenceCode;
        PerformedByUserId = performedByUserId;
        OccurredAt = occurredAt ?? DateTime.UtcNow;
        PayloadHash = payloadHash;
        FailureReason = failureReason;
    }
}
