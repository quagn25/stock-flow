using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.DTOs;

public class PaymentEventDto
{
    public long Id { get; set; }
    public long PaymentId { get; set; }
    public PaymentEventType EventType { get; set; }
    public PaymentStatus? PreviousStatus { get; set; }
    public PaymentStatus NewStatus { get; set; }
    public decimal Amount { get; set; }
    public string? ReferenceCode { get; set; }
    public string Provider { get; set; } = string.Empty;
    public Guid? PerformedByUserId { get; set; }
    public DateTime OccurredAt { get; set; }
    public string? FailureReason { get; set; }
}
