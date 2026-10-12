using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.Providers;

public interface IPaymentGatewayProvider
{
    PaymentMethod Method { get; }
    string ProviderName { get; }
    Task<PaymentWebhookResult> VerifyAndParseWebhookAsync(PaymentWebhookPayload payload, CancellationToken ct = default);
}

public interface IPaymentProviderFactory
{
    IPaymentGatewayProvider GetProvider(PaymentMethod method);
    IPaymentGatewayProvider GetProvider(string providerName);
}
