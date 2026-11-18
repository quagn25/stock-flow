using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Domain.Entities;

public class PaymentTests
{
    [Fact]
    public void Constructor_WithValidData_ShouldInitializeWithPendingStatus()
    {
        var payment = new Payment(100, PaymentMethod.COD, 500000m);

        Assert.Equal(100, payment.OrderId);
        Assert.Equal(PaymentMethod.COD, payment.Method);
        Assert.Equal(500000m, payment.Amount);
        Assert.Equal(PaymentStatus.Pending, payment.Status);
        Assert.Null(payment.PaidAt);
        Assert.Null(payment.TransactionCode);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-100)]
    public void Constructor_WithInvalidAmount_ShouldThrowArgumentException(decimal invalidAmount)
    {
        Assert.Throws<ArgumentException>(() => new Payment(1, PaymentMethod.COD, invalidAmount));
    }

    [Fact]
    public void MarkAsPaid_WhenCOD_AllowsNullTransactionCode()
    {
        var payment = new Payment(1, PaymentMethod.COD, 100000m);

        payment.MarkAsPaid(null);

        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.NotNull(payment.PaidAt);
        Assert.Null(payment.TransactionCode);
    }

    [Fact]
    public void MarkAsPaid_WhenBankTransferWithoutTransactionCode_ShouldThrowArgumentException()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 100000m);

        var ex = Assert.Throws<ArgumentException>(() => payment.MarkAsPaid(null));
        Assert.Contains("Transaction code is required", ex.Message);
    }

    [Fact]
    public void MarkAsPaid_WhenAlreadyPaid_ShouldThrowInvalidOperationException()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 100000m);
        payment.MarkAsPaid("TX123");

        var ex = Assert.Throws<InvalidOperationException>(() => payment.MarkAsPaid("TX123"));
        Assert.Contains("already marked as completed", ex.Message);
    }

    [Fact]
    public void MarkAsPaid_WhenFailed_ShouldThrowInvalidOperationException()
    {
        var payment = new Payment(1, PaymentMethod.COD, 100000m);
        payment.MarkAsFailed("Lỗi mạng");

        Assert.Throws<InvalidOperationException>(() => payment.MarkAsPaid(null));
    }

    [Fact]
    public void MarkAsFailed_WhenPending_ShouldSetStatusAndReason()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);

        payment.MarkAsFailed("Giao dịch bị từ chối");

        Assert.Equal(PaymentStatus.Failed, payment.Status);
        Assert.Equal("Giao dịch bị từ chối", payment.FailureReason);
    }

    [Fact]
    public void MarkAsFailed_WhenNotPending_ShouldThrowInvalidOperationException()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        payment.MarkAsPaid("VNPAY123");

        Assert.Throws<InvalidOperationException>(() => payment.MarkAsFailed("Lỗi"));
    }

    [Fact]
    public void MarkAsRefunded_WhenPaid_ShouldSetRefundedStatusAndReference()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        payment.MarkAsPaid("VNPAY123");

        payment.MarkAsRefunded("REF-9999");

        Assert.Equal(PaymentStatus.Refunded, payment.Status);
        Assert.Equal("REF-9999", payment.RefundReference);
        Assert.NotNull(payment.RefundedAt);
    }

    [Fact]
    public void MarkAsRefunded_WhenPending_ShouldThrowInvalidOperationException()
    {
        var payment = new Payment(1, PaymentMethod.COD, 100000m);

        Assert.Throws<InvalidOperationException>(() => payment.MarkAsRefunded("REF-9999"));
    }

    [Fact]
    public void MarkAsRefunded_WithEmptyReference_ShouldThrowArgumentException()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 100000m);
        payment.MarkAsPaid("BT123");

        Assert.Throws<ArgumentException>(() => payment.MarkAsRefunded(""));
    }

    [Fact]
    public void MarkAsPaidFromFailed_WhenFailed_ShouldTransitionToPaid()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        payment.MarkAsFailed("Lỗi thanh toán");

        payment.MarkAsPaidFromFailed("VNP-RECOVER-1", "Đối soát muộn");

        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.Equal("VNP-RECOVER-1", payment.TransactionCode);
        Assert.Equal("Đối soát muộn", payment.FailureReason);
        Assert.NotNull(payment.PaidAt);
    }

    [Fact]
    public void MarkAsPaidFromFailed_WhenPending_ShouldThrowInvalidOperationException()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);

        Assert.Throws<InvalidOperationException>(() => payment.MarkAsPaidFromFailed("VNP-123"));
    }
}
