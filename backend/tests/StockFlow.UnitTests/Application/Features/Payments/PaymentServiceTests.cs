using AutoMapper;
using FluentValidation;
using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Application.Features.Payments.Services;
using StockFlow.Application.Features.Payments.Validators;
using StockFlow.Application.Mappings;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Payments;

[Trait("Feature", "Payments")]
public class PaymentServiceTests
{
    private readonly Mock<IPaymentRepository> _paymentRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IPaymentProviderFactory> _providerFactoryMock;
    private readonly Mock<ILogger<PaymentService>> _loggerMock;
    private readonly Mock<MediatR.IMediator> _mediatorMock;
    private readonly IMapper _mapper;
    private readonly PaymentService _paymentService;

    public PaymentServiceTests()
    {
        _paymentRepoMock = new Mock<IPaymentRepository>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _unitOfWorkMock.Setup(u => u.ExecuteInTransactionAsync(
                It.IsAny<Func<CancellationToken, Task<bool>>>(),
                It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((fn, ct) => fn(ct));
        _providerFactoryMock = new Mock<IPaymentProviderFactory>();
        _loggerMock = new Mock<ILogger<PaymentService>>();
        _mediatorMock = new Mock<MediatR.IMediator>();

        var mapperMock = new Mock<IMapper>();
        mapperMock.Setup(m => m.Map<PaymentDto>(It.IsAny<Payment>()))
            .Returns((Payment p) => new PaymentDto
            {
                Id = p.Id,
                OrderId = p.OrderId,
                Method = p.Method,
                Status = p.Status,
                Amount = p.Amount,
                TransactionCode = p.TransactionCode,
                RefundReference = p.RefundReference
            });
        _mapper = mapperMock.Object;

        _paymentService = new PaymentService(
            _paymentRepoMock.Object,
            _unitOfWorkMock.Object,
            _mapper,
            _providerFactoryMock.Object,
            new VerifyBankTransferRequestValidator(),
            new MarkPaymentFailedRequestValidator(),
            new RefundPaymentRequestValidator(),
            new PaymentListQueryValidator(),
            _loggerMock.Object,
            _mediatorMock.Object);
    }

    [Fact]
    public async Task ConfirmCodPayment_WhenValid_ShouldMarkPaidAndCreateEvent()
    {
        var payment = new Payment(1, PaymentMethod.COD, 250000m);
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);

        var adminId = Guid.NewGuid();
        var request = new ConfirmCodRequest { Note = "Đã thu đủ 250k tiền mặt" };

        var result = await _paymentService.ConfirmCodPaymentAsync(1, adminId, request);

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        _paymentRepoMock.Verify(r => r.AddEventAsync(It.Is<PaymentEvent>(e =>
            e.EventType == PaymentEventType.Paid &&
            e.Provider == "COD" &&
            e.PerformedByUserId == adminId)), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ConfirmCodPayment_WhenNonCod_ShouldReturnInvalidMethodError()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 250000m);
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);

        var result = await _paymentService.ConfirmCodPaymentAsync(1, Guid.NewGuid(), new ConfirmCodRequest());

        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Payment.InvalidMethod", result.Error.Code);
    }

    [Fact]
    public async Task VerifyBankTransfer_WhenAmountMismatch_ShouldReturnAmountMismatchError()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 500000m);
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);

        var request = new VerifyBankTransferRequest
        {
            TransactionCode = "FT123456",
            ReceivedAmount = 450000m // Thiếu 50k
        };

        var result = await _paymentService.VerifyBankTransferPaymentAsync(1, Guid.NewGuid(), request);

        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Payment.AmountMismatch", result.Error.Code);
    }

    [Fact]
    public async Task VerifyBankTransfer_WhenDuplicateCode_ShouldReturnConflictError()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 500000m);
        var existingOtherPayment = new Payment(2, PaymentMethod.BankTransfer, 500000m);
        typeof(Payment).GetProperty("Id")!.SetValue(existingOtherPayment, 2L);

        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);
        _paymentRepoMock.Setup(r => r.GetByTransactionCodeAsync("FT123456")).ReturnsAsync(existingOtherPayment);

        var request = new VerifyBankTransferRequest
        {
            TransactionCode = "FT123456",
            ReceivedAmount = 500000m
        };

        var result = await _paymentService.VerifyBankTransferPaymentAsync(1, Guid.NewGuid(), request);

        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Payment.DuplicateTransactionCode", result.Error.Code);
    }

    [Fact]
    public async Task VerifyBankTransfer_WhenValid_ShouldMarkPaidAndCreateEvent()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 500000m);
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);
        _paymentRepoMock.Setup(r => r.GetByTransactionCodeAsync("FT123456")).ReturnsAsync((Payment?)null);

        var adminId = Guid.NewGuid();
        var request = new VerifyBankTransferRequest
        {
            TransactionCode = "FT123456",
            ReceivedAmount = 500000m
        };

        var result = await _paymentService.VerifyBankTransferPaymentAsync(1, adminId, request);

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.Equal("FT123456", payment.TransactionCode);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task RefundPayment_WhenPending_ShouldReturnInvalidStatusError()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 500000m);
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);

        var request = new RefundPaymentRequest
        {
            RefundReference = "REF-123",
            Reason = "Khách hủy đơn"
        };

        var result = await _paymentService.RefundPaymentAsync(1, Guid.NewGuid(), request);

        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Payment.InvalidStatus", result.Error.Code);
    }

    [Fact]
    public async Task RefundPayment_WhenPaid_ShouldMarkRefundedAndCreateEvent()
    {
        var payment = new Payment(1, PaymentMethod.BankTransfer, 500000m);
        payment.MarkAsPaid("FT123");
        _paymentRepoMock.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(payment);

        var adminId = Guid.NewGuid();
        var request = new RefundPaymentRequest
        {
            RefundReference = "REF-999",
            Reason = "Khách hàng đổi ý trước khi ship"
        };

        var result = await _paymentService.RefundPaymentAsync(1, adminId, request);

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Refunded, payment.Status);
        Assert.Equal("REF-999", payment.RefundReference);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ProcessWebhook_WhenInvalidSignature_ShouldReturnInvalidSignatureError()
    {
        var providerMock = new Mock<IPaymentGatewayProvider>();
        providerMock.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult { IsValidSignature = false });

        _providerFactoryMock.Setup(f => f.GetProvider("VNPay")).Returns(providerMock.Object);

        var result = await _paymentService.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload());

        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Payment.InvalidSignature", result.Error.Code);
    }

    [Fact]
    public async Task ProcessWebhook_WhenSuccessCallback_ShouldMarkPaid()
    {
        var payment = new Payment(10, PaymentMethod.VNPay, 1000000m);
        _paymentRepoMock.Setup(r => r.GetByOrderIdAsync(10)).ReturnsAsync(payment);

        var providerMock = new Mock<IPaymentGatewayProvider>();
        providerMock.Setup(p => p.Method).Returns(PaymentMethod.VNPay);
        providerMock.Setup(p => p.ProviderName).Returns("VNPay");
        providerMock.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 10,
                Amount = 1000000m,
                TransactionCode = "VNP12345"
            });

        _providerFactoryMock.Setup(f => f.GetProvider("VNPay")).Returns(providerMock.Object);

        var result = await _paymentService.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload());

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.Equal("VNP12345", payment.TransactionCode);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ProcessWebhook_WhenAlreadyPaid_ShouldBeIdempotentWithoutCallingSaveChanges()
    {
        var payment = new Payment(10, PaymentMethod.VNPay, 1000000m);
        payment.MarkAsPaid("VNP12345");
        _paymentRepoMock.Setup(r => r.GetByOrderIdAsync(10)).ReturnsAsync(payment);

        var providerMock = new Mock<IPaymentGatewayProvider>();
        providerMock.Setup(p => p.Method).Returns(PaymentMethod.VNPay);
        providerMock.Setup(p => p.ProviderName).Returns("VNPay");
        providerMock.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 10,
                Amount = 1000000m,
                TransactionCode = "VNP12345"
            });

        _providerFactoryMock.Setup(f => f.GetProvider("VNPay")).Returns(providerMock.Object);

        var result = await _paymentService.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload());

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, result.Value.Status);
        // SaveChanges should not be called again
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Never);
    }

    [Fact]
    public async Task ProcessWebhook_WhenOrderIdNull_UsesOrderCode()
    {
        var payment = new Payment(10, PaymentMethod.VNPay, 500000m);
        _paymentRepoMock.Setup(r => r.GetByOrderCodeAsync("ORD-TEST-99")).ReturnsAsync(payment);

        var providerMock = new Mock<IPaymentGatewayProvider>();
        providerMock.Setup(p => p.Method).Returns(PaymentMethod.VNPay);
        providerMock.Setup(p => p.ProviderName).Returns("VNPay");
        providerMock.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = null,
                OrderCode = "ORD-TEST-99",
                Amount = 500000m,
                TransactionCode = "VNPAY-99"
            });

        _providerFactoryMock.Setup(f => f.GetProvider("VNPay")).Returns(providerMock.Object);

        var result = await _paymentService.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload());

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.Equal("VNPAY-99", payment.TransactionCode);
        _paymentRepoMock.Verify(r => r.GetByOrderCodeAsync("ORD-TEST-99"), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ProcessWebhook_WhenPaymentWasFailed_RecoversToPaid()
    {
        var payment = new Payment(10, PaymentMethod.VNPay, 500000m);
        payment.MarkAsFailed("Lỗi ban đầu");
        _paymentRepoMock.Setup(r => r.GetByOrderIdAsync(10)).ReturnsAsync(payment);

        var providerMock = new Mock<IPaymentGatewayProvider>();
        providerMock.Setup(p => p.Method).Returns(PaymentMethod.VNPay);
        providerMock.Setup(p => p.ProviderName).Returns("VNPay");
        providerMock.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 10,
                Amount = 500000m,
                TransactionCode = "VNPAY-RECOVER"
            });

        _providerFactoryMock.Setup(f => f.GetProvider("VNPay")).Returns(providerMock.Object);

        var result = await _paymentService.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload());

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.Equal("VNPAY-RECOVER", payment.TransactionCode);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task GetPaymentSummaryAsync_ReturnsSummaryData()
    {
        var expectedSummary = new PaymentSummaryDto
        {
            PendingCount = 3,
            PendingAmount = 150000m,
            PaidCount = 5,
            PaidAmount = 500000m,
            FailedCount = 1,
            RefundedCount = 1,
            RefundedAmount = 50000m
        };
        _paymentRepoMock.Setup(r => r.GetSummaryAsync()).ReturnsAsync(expectedSummary);

        var result = await _paymentService.GetPaymentSummaryAsync();

        Assert.True(result.IsSuccess);
        Assert.Equal(3, result.Value.PendingCount);
        Assert.Equal(500000m, result.Value.PaidAmount);
    }
}
