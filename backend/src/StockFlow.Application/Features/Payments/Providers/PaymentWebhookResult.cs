namespace StockFlow.Application.Features.Payments.Providers;

public class PaymentWebhookResult
{
    public bool IsValidSignature { get; set; }
    public bool IsSuccess { get; set; }
    public string Provider { get; set; } = string.Empty;
    public string? TransactionCode { get; set; }
    public long? OrderId { get; set; }
    public string? OrderCode { get; set; }
    public decimal Amount { get; set; }
    public string? ProviderEventId { get; set; }
    public string? ErrorMessage { get; set; }
    public string? PayloadHash { get; set; }
}
