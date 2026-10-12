namespace StockFlow.Application.Features.Payments.Providers;

public class PaymentWebhookPayload
{
    public IDictionary<string, string> QueryParams { get; set; } = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
    public string? Body { get; set; }
    public IDictionary<string, string> Headers { get; set; } = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
}

public class PaymentGatewayOptions
{
    public string VnPayHashSecret { get; set; } = "TEST_VNPAY_SECRET_KEY";
    public string MoMoSecretKey { get; set; } = "TEST_MOMO_SECRET_KEY";
}
