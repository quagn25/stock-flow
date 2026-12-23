namespace StockFlow.Application.Features.Payments.Providers;

public class PaymentWebhookPayload
{
    public IDictionary<string, string> QueryParams { get; set; } = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    public string? Body { get; set; }
    public IDictionary<string, string> Headers { get; set; } = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
}

public class PaymentGatewayOptions
{
    public string VnPayHashSecret { get; set; } = string.Empty;
    public string MoMoSecretKey { get; set; } = string.Empty;
    public string MoMoAccessKey { get; set; } = string.Empty;
}
