using MediatR;

namespace StockFlow.Application.Features.Payments.Events;

public record PaymentFailedEvent(
    long OrderId,
    long PaymentId,
    decimal Amount,
    string Reason,
    Guid? PerformedByUserId = null
) : INotification;
