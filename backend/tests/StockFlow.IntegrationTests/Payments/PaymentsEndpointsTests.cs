using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace StockFlow.IntegrationTests.Payments;

[Trait("Feature", "Payments")]
public class PaymentsEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _adminClient;

    public PaymentsEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _adminClient = factory.CreateClient();
    }

    private async Task<Payment> CreateTestPaymentAsync(PaymentMethod method, decimal amount)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var customer = new Customer(Guid.NewGuid(), $"Cust {Guid.NewGuid()}", $"c_{Guid.NewGuid()}@example.com", "0987654321", "HCM");
        db.Customers.Add(customer);
        await db.SaveChangesAsync();

        var orderCode = $"ORD-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";
        var order = new Order(orderCode, customer.Id, "Recipient", "0987654321", "HCM");
        order.CalculateTotal();
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var payment = new Payment(order.Id, method, amount);
        order.SetPayment(payment);
        db.Payments.Add(payment);
        await db.SaveChangesAsync();

        return payment;
    }

    [Fact]
    public async Task GetPayments_AsAdmin_Returns200Ok()
    {
        await CreateTestPaymentAsync(PaymentMethod.COD, 100000m);

        var response = await _adminClient.GetAsync("/api/admin/payments");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetPayments_AsNonAdmin_Returns403Forbidden()
    {
        var nonAdminClient = _factory.CreateClient();
        nonAdminClient.DefaultRequestHeaders.Add("X-Test-Role", "Customer");

        var response = await nonAdminClient.GetAsync("/api/admin/payments");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task ConfirmCod_WhenValid_Returns200OkAndPaidStatus()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.COD, 200000m);

        var request = new ConfirmCodRequest { Note = "Đã nhận tiền từ shipper" };
        var response = await _adminClient.PostAsJsonAsync($"/api/admin/payments/{payment.Id}/confirm-cod", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.NotNull(result);
        Assert.Equal(PaymentStatus.Paid, result.Status);
    }

    [Fact]
    public async Task VerifyBankTransfer_WhenAmountMismatch_Returns400BadRequest()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.BankTransfer, 500000m);

        var request = new VerifyBankTransferRequest
        {
            TransactionCode = $"FT-{Guid.NewGuid():N}",
            ReceivedAmount = 400000m // Sai số tiền
        };

        var response = await _adminClient.PostAsJsonAsync($"/api/admin/payments/{payment.Id}/verify-bank-transfer", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task VerifyBankTransfer_WhenValid_Returns200Ok()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.BankTransfer, 500000m);
        var txCode = $"FT-{Guid.NewGuid():N}";

        var request = new VerifyBankTransferRequest
        {
            TransactionCode = txCode,
            ReceivedAmount = 500000m
        };

        var response = await _adminClient.PostAsJsonAsync($"/api/admin/payments/{payment.Id}/verify-bank-transfer", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.NotNull(result);
        Assert.Equal(PaymentStatus.Paid, result.Status);
        Assert.Equal(txCode, result.TransactionCode);
    }

    [Fact]
    public async Task RefundPayment_WhenPending_Returns400BadRequest()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.BankTransfer, 300000m);

        var request = new RefundPaymentRequest
        {
            RefundReference = $"REF-{Guid.NewGuid():N}",
            Reason = "Đơn chưa thanh toán không được hoàn tiền"
        };

        var response = await _adminClient.PostAsJsonAsync($"/api/admin/payments/{payment.Id}/refund", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task RefundPayment_WhenPaid_Returns200Ok()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.BankTransfer, 300000m);

        // Mark as Paid first
        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await db.Payments.FindAsync(payment.Id);
            p!.MarkAsPaid("TX-INITIAL");
            await db.SaveChangesAsync();
        }

        var refCode = $"REF-{Guid.NewGuid():N}";
        var request = new RefundPaymentRequest
        {
            RefundReference = refCode,
            Reason = "Khách hàng đổi trả hợp lệ"
        };

        var response = await _adminClient.PostAsJsonAsync($"/api/admin/payments/{payment.Id}/refund", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.NotNull(result);
        Assert.Equal(PaymentStatus.Refunded, result.Status);
        Assert.Equal(refCode, result.RefundReference);
    }

    [Fact]
    public async Task Webhook_WhenValidVnPaySignature_UpdatesPaymentToPaidAndReturnsStandardizedJson()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.VNPay, 150000m);

        var rawData = $"vnp_Amount=15000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP9999&vnp_TxnRef={payment.OrderId}";
        var hash = ComputeVnPayHmac("TEST_VNPAY_SECRET_KEY", rawData);

        var client = _factory.CreateClient();
        var response = await client.PostAsync(
            $"/api/payments/webhooks/vnpay?vnp_TxnRef={payment.OrderId}&vnp_Amount=15000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP9999&vnp_SecureHash={hash}",
            null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<System.Text.Json.Nodes.JsonObject>();
        Assert.NotNull(json);
        Assert.Equal("00", json["RspCode"]?.ToString());
        Assert.Equal("Confirm Success", json["Message"]?.ToString());

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var updatedPayment = await db.Payments.FindAsync(payment.Id);
        Assert.NotNull(updatedPayment);
        Assert.Equal(PaymentStatus.Paid, updatedPayment.Status);

        var updatedOrder = await db.Orders.FindAsync(payment.OrderId);
        Assert.NotNull(updatedOrder);
        Assert.Equal(OrderStatus.Confirmed, updatedOrder.Status);
    }

    [Fact]
    public async Task Webhook_WhenOrderCodeUsedInsteadOfOrderId_UpdatesPaymentToPaid()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.VNPay, 250000m);

        string orderCode;
        using (var setupScope = _factory.Services.CreateScope())
        {
            var setupDb = setupScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await setupDb.Payments.Include(x => x.Order).FirstAsync(x => x.Id == payment.Id);
            orderCode = p.Order.OrderCode;
        }

        var rawData = $"vnp_Amount=25000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP8888&vnp_TxnRef={orderCode}";
        var hash = ComputeVnPayHmac("TEST_VNPAY_SECRET_KEY", rawData);

        var client = _factory.CreateClient();
        var response = await client.PostAsync(
            $"/api/payments/webhooks/vnpay?vnp_TxnRef={orderCode}&vnp_Amount=25000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP8888&vnp_SecureHash={hash}",
            null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using (var verifyScope = _factory.Services.CreateScope())
        {
            var verifyDb = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var updatedPayment = await verifyDb.Payments.FindAsync(payment.Id);
            Assert.NotNull(updatedPayment);
            Assert.Equal(PaymentStatus.Paid, updatedPayment.Status);
        }
    }

    [Fact]
    public async Task Webhook_WhenPaymentFailed_RecoversToPaidWithAuditLog()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.VNPay, 180000m);

        using (var setupScope = _factory.Services.CreateScope())
        {
            var setupDb = setupScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var p = await setupDb.Payments.FindAsync(payment.Id);
            p!.MarkAsFailed("Giao dịch tạm thời thất bại");
            await setupDb.SaveChangesAsync();
        }

        var rawData = $"vnp_Amount=18000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP7777&vnp_TxnRef={payment.OrderId}";
        var hash = ComputeVnPayHmac("TEST_VNPAY_SECRET_KEY", rawData);

        var client = _factory.CreateClient();
        var response = await client.PostAsync(
            $"/api/payments/webhooks/vnpay?vnp_TxnRef={payment.OrderId}&vnp_Amount=18000000&vnp_ResponseCode=00&vnp_TransactionNo=VNP7777&vnp_SecureHash={hash}",
            null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using (var verifyScope = _factory.Services.CreateScope())
        {
            var verifyDb = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var updatedPayment = await verifyDb.Payments.Include(x => x.Events).FirstAsync(x => x.Id == payment.Id);
            Assert.Equal(PaymentStatus.Paid, updatedPayment.Status);
            Assert.Contains(updatedPayment.Events, e => e.NewStatus == PaymentStatus.Paid && e.PreviousStatus == PaymentStatus.Failed);
        }
    }

    [Fact]
    public async Task Webhook_MoMo_WhenValid_ReturnsStandardizedJson()
    {
        var payment = await CreateTestPaymentAsync(PaymentMethod.MoMo, 200000m);

        var rawData =
            $"accessKey=TEST_MOMO_ACCESS_KEY" +
            $"&amount=200000" +
            $"&extraData=" +
            $"&message=Success" +
            $"&orderId={payment.OrderId}" +
            $"&orderInfo=Thanh toan don hang" +
            $"&orderType=momo_wallet" +
            $"&partnerCode=MOMO" +
            $"&payType=qr" +
            $"&requestId=REQ999" +
            $"&responseTime=1700000000000" +
            $"&resultCode=0" +
            $"&transId=MM999";
        var hash = ComputeMoMoHmac("TEST_MOMO_SECRET_KEY", rawData);

        var payload = new
        {
            amount = 200000m,
            extraData = "",
            message = "Success",
            orderId = payment.OrderId.ToString(),
            orderInfo = "Thanh toan don hang",
            orderType = "momo_wallet",
            partnerCode = "MOMO",
            payType = "qr",
            requestId = "REQ999",
            responseTime = 1700000000000L,
            resultCode = 0,
            transId = "MM999",
            signature = hash
        };

        var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/payments/webhooks/momo", payload);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadFromJsonAsync<System.Text.Json.Nodes.JsonObject>();
        Assert.NotNull(json);
        Assert.Equal("0", json["resultCode"]?.ToString());
        Assert.Equal("Success", json["message"]?.ToString());
    }

    [Fact]
    public async Task GetSummary_ReturnsSystemWideSummary()
    {
        await CreateTestPaymentAsync(PaymentMethod.COD, 120000m);

        var response = await _adminClient.GetAsync("/api/admin/payments/summary");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var summary = await response.Content.ReadFromJsonAsync<PaymentSummaryDto>();
        Assert.NotNull(summary);
        Assert.True(summary.PendingCount >= 1);
    }

    private static string ComputeVnPayHmac(string key, string data)
    {
        var keyBytes = System.Text.Encoding.UTF8.GetBytes(key);
        var dataBytes = System.Text.Encoding.UTF8.GetBytes(data);
        using var hmac = new System.Security.Cryptography.HMACSHA512(keyBytes);
        var hash = hmac.ComputeHash(dataBytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private static string ComputeMoMoHmac(string key, string data)
    {
        var keyBytes = System.Text.Encoding.UTF8.GetBytes(key);
        var dataBytes = System.Text.Encoding.UTF8.GetBytes(data);
        using var hmac = new System.Security.Cryptography.HMACSHA256(keyBytes);
        var hash = hmac.ComputeHash(dataBytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
