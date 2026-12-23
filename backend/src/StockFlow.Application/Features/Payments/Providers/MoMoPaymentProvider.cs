using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.Providers;

public class MoMoPaymentProvider : IPaymentGatewayProvider
{
    private readonly PaymentGatewayOptions _options;

    public PaymentMethod Method => PaymentMethod.MoMo;
    public string ProviderName => "MoMo";

    public MoMoPaymentProvider(IOptions<PaymentGatewayOptions> options)
    {
        _options = options.Value;
    }

    public async Task<PaymentWebhookResult> VerifyAndParseWebhookAsync(PaymentWebhookPayload payload, CancellationToken ct = default)
    {
        var secretKey = _options.MoMoSecretKey;
        var body = payload.Body ?? string.Empty;

        bool isValidSignature = false;
        bool isSuccess = false;
        string? transactionCode = null;
        long? orderId = null;
        string? orderCode = null;
        decimal amount = 0;
        string? providerEventId = null;
        string? errorMessage = null;

        var payloadHash = !string.IsNullOrEmpty(body) ? ComputeSha256(body) : null;

        if (!string.IsNullOrWhiteSpace(body))
        {
            try
            {
                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;

                var momoOrderId = root.TryGetProperty("orderId", out var orderIdElem) ? orderIdElem.GetString() : null;
                var rawAmount = root.TryGetProperty("amount", out var amountElem) ? amountElem.GetDecimal() : 0;
                var extraData = root.TryGetProperty("extraData", out var extraDataElem) ? extraDataElem.GetString() ?? string.Empty : string.Empty;
                var orderInfo = root.TryGetProperty("orderInfo", out var orderInfoElem) ? orderInfoElem.GetString() ?? string.Empty : string.Empty;
                var orderType = root.TryGetProperty("orderType", out var orderTypeElem) ? orderTypeElem.GetString() ?? string.Empty : string.Empty;
                var partnerCode = root.TryGetProperty("partnerCode", out var partnerCodeElem) ? partnerCodeElem.GetString() ?? string.Empty : string.Empty;
                var payType = root.TryGetProperty("payType", out var payTypeElem) ? payTypeElem.GetString() ?? string.Empty : string.Empty;
                var requestId = root.TryGetProperty("requestId", out var requestIdElem) ? requestIdElem.GetString() ?? string.Empty : string.Empty;
                var responseTime = root.TryGetProperty("responseTime", out var responseTimeElem)
                    ? (responseTimeElem.ValueKind == JsonValueKind.String ? responseTimeElem.GetString() ?? string.Empty : responseTimeElem.GetRawText())
                    : string.Empty;
                var transId = root.TryGetProperty("transId", out var transElem)
                    ? (transElem.ValueKind == JsonValueKind.String ? transElem.GetString() : transElem.GetRawText())
                    : null;
                var resultCode = root.TryGetProperty("resultCode", out var codeElem) ? codeElem.GetInt32() : -1;
                var signature = root.TryGetProperty("signature", out var sigElem) ? sigElem.GetString() : null;
                var message = root.TryGetProperty("message", out var msgElem) ? msgElem.GetString() ?? string.Empty : string.Empty;

                amount = rawAmount;
                transactionCode = transId;
                providerEventId = transId;
                isSuccess = resultCode == 0;
                if (!isSuccess) errorMessage = !string.IsNullOrEmpty(message) ? message : $"MoMo result code: {resultCode}";

                if (long.TryParse(momoOrderId, out var parsedId))
                {
                    orderId = parsedId;
                }
                else
                {
                    orderCode = momoOrderId;
                }

                if (!string.IsNullOrWhiteSpace(secretKey) &&
                    !string.IsNullOrWhiteSpace(_options.MoMoAccessKey) &&
                    !string.IsNullOrEmpty(signature))
                {
                    // Full MoMo IPN v2 canonical signing string (alphabetical order)
                    var rawHash =
                        $"accessKey={_options.MoMoAccessKey}" +
                        $"&amount={rawAmount}" +
                        $"&extraData={extraData}" +
                        $"&message={message}" +
                        $"&orderId={momoOrderId}" +
                        $"&orderInfo={orderInfo}" +
                        $"&orderType={orderType}" +
                        $"&partnerCode={partnerCode}" +
                        $"&payType={payType}" +
                        $"&requestId={requestId}" +
                        $"&responseTime={responseTime}" +
                        $"&resultCode={resultCode}" +
                        $"&transId={transId}";
                    var expectedSignature = HmacSha256(secretKey, rawHash);
                    var expectedBytes = Encoding.UTF8.GetBytes(expectedSignature.ToLowerInvariant());
                    var actualBytes = Encoding.UTF8.GetBytes(signature.Trim().ToLowerInvariant());
                    isValidSignature = expectedBytes.Length == actualBytes.Length
                        && CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);
                }
            }
            catch (Exception ex) when (ex is JsonException or InvalidOperationException or FormatException)
            {
                errorMessage = "Invalid JSON body format.";
            }
        }

        return await Task.FromResult(new PaymentWebhookResult
        {
            IsValidSignature = isValidSignature,
            IsSuccess = isSuccess,
            Provider = ProviderName,
            TransactionCode = transactionCode,
            OrderId = orderId,
            OrderCode = orderCode,
            Amount = amount,
            ProviderEventId = providerEventId,
            PayloadHash = payloadHash,
            ErrorMessage = errorMessage
        });
    }

    private static string HmacSha256(string key, string data)
    {
        var keyBytes = Encoding.UTF8.GetBytes(key);
        var dataBytes = Encoding.UTF8.GetBytes(data);
        using var hmac = new HMACSHA256(keyBytes);
        var hash = hmac.ComputeHash(dataBytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private static string ComputeSha256(string data)
    {
        var bytes = Encoding.UTF8.GetBytes(data);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
