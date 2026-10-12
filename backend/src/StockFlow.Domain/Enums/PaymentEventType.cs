namespace StockFlow.Domain.Enums;

public enum PaymentEventType
{
    Created = 1,
    Paid = 2,
    Failed = 3,
    Refunded = 4,
    WebhookReceived = 5
}
