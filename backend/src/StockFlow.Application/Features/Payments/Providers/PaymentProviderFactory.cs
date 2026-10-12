using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.Providers;

public class PaymentProviderFactory : IPaymentProviderFactory
{
    private readonly IEnumerable<IPaymentGatewayProvider> _providers;

    public PaymentProviderFactory(IEnumerable<IPaymentGatewayProvider> providers)
    {
        _providers = providers;
    }

    public IPaymentGatewayProvider GetProvider(PaymentMethod method)
    {
        return _providers.FirstOrDefault(p => p.Method == method)
            ?? throw new NotSupportedException($"Payment provider for {method} is not supported.");
    }

    public IPaymentGatewayProvider GetProvider(string providerName)
    {
        return _providers.FirstOrDefault(p => p.ProviderName.Equals(providerName, StringComparison.OrdinalIgnoreCase))
            ?? throw new NotSupportedException($"Payment provider '{providerName}' is not supported.");
    }
}
