using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.Providers;

public class VnPayPaymentProvider : IPaymentGatewayProvider
{
    private readonly PaymentGatewayOptions _options;

    public PaymentMethod Method => PaymentMethod.VNPay;
    public string ProviderName => "VNPay";

    public VnPayPaymentProvider(IOptions<PaymentGatewayOptions> options)
    {
        _options = options.Value;
    }

    public async Task<PaymentWebhookResult> VerifyAndParseWebhookAsync(PaymentWebhookPayload payload, CancellationToken ct = default)
    {
        var query = payload.QueryParams;
        var hashSecret = _options.VnPayHashSecret;

        query.TryGetValue("vnp_SecureHash", out var vnp_SecureHash);
        query.TryGetValue("vnp_TxnRef", out var vnp_TxnRef);
        query.TryGetValue("vnp_Amount", out var vnp_AmountStr);
        query.TryGetValue("vnp_ResponseCode", out var vnp_ResponseCode);
        query.TryGetValue("vnp_TransactionNo", out var vnp_TransactionNo);

        // Calculate hash from sorted keys
        var sortedParams = query
            .Where(k => !string.IsNullOrEmpty(k.Key) &&
                        !k.Key.Equals("vnp_SecureHash", StringComparison.OrdinalIgnoreCase) &&
                        !k.Key.Equals("vnp_SecureHashType", StringComparison.OrdinalIgnoreCase))
            .OrderBy(k => k.Key, StringComparer.Ordinal)
            .ToDictionary(k => k.Key, k => k.Value);

        var rawData = string.Join(
            "&",
            sortedParams.Select(kv => $"{System.Net.WebUtility.UrlEncode(kv.Key)}={System.Net.WebUtility.UrlEncode(kv.Value)}"));

        bool isValidSignature = false;

        if (!string.IsNullOrWhiteSpace(hashSecret) && !string.IsNullOrEmpty(vnp_SecureHash))
        {
            var calculatedHash = HmacSha512(hashSecret, rawData);
            var expectedBytes = Encoding.UTF8.GetBytes(calculatedHash.ToLowerInvariant());
            var actualBytes = Encoding.UTF8.GetBytes(vnp_SecureHash.Trim().ToLowerInvariant());
            isValidSignature = expectedBytes.Length == actualBytes.Length
                && CryptographicOperations.FixedTimeEquals(expectedBytes, actualBytes);
        }

        decimal amount = 0;
        if (long.TryParse(vnp_AmountStr, out var rawAmount))
        {
            amount = rawAmount / 100m; // VNPay returns amount * 100
        }

        bool isSuccess = vnp_ResponseCode == "00";
        var payloadHash = ComputeSha256(rawData);

        long? orderId = null;
        string? orderCode = null;

        if (long.TryParse(vnp_TxnRef, out var parsedId))
        {
            orderId = parsedId;
        }
        else
        {
            orderCode = vnp_TxnRef;
        }

        return await Task.FromResult(new PaymentWebhookResult
        {
            IsValidSignature = isValidSignature,
            IsSuccess = isSuccess,
            Provider = ProviderName,
            TransactionCode = string.IsNullOrWhiteSpace(vnp_TransactionNo) ? null : vnp_TransactionNo,
            OrderId = orderId,
            OrderCode = orderCode,
            Amount = amount,
            ProviderEventId = vnp_TransactionNo,
            PayloadHash = payloadHash,
            ErrorMessage = isSuccess ? null : $"VNPay response code: {vnp_ResponseCode}"
        });
    }

    private static string HmacSha512(string key, string data)
    {
        var keyBytes = Encoding.UTF8.GetBytes(key);
        var dataBytes = Encoding.UTF8.GetBytes(data);
        using var hmac = new HMACSHA512(keyBytes);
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
