using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Providers;

namespace StockFlow.Application.Features.Payments.Services;

public interface IPaymentService
{
    Task<Result<PagedList<PaymentDto>>> GetPagedPaymentsAsync(PaymentListQuery query);
    Task<Result<PaymentDto>> GetPaymentByIdAsync(long id);
    Task<Result<List<PaymentEventDto>>> GetPaymentHistoryAsync(long paymentId);
    Task<Result<PaymentDto>> ConfirmCodPaymentAsync(long paymentId, Guid adminUserId, ConfirmCodRequest request);
    Task<Result<PaymentDto>> VerifyBankTransferPaymentAsync(long paymentId, Guid adminUserId, VerifyBankTransferRequest request);
    Task<Result<PaymentDto>> MarkPaymentFailedAsync(long paymentId, Guid? adminUserId, MarkPaymentFailedRequest request);
    Task<Result<PaymentDto>> RefundPaymentAsync(long paymentId, Guid adminUserId, RefundPaymentRequest request);
    Task<Result<PaymentDto>> ProcessWebhookAsync(string provider, PaymentWebhookPayload payload, CancellationToken ct = default);
    Task<Result<PaymentSummaryDto>> GetPaymentSummaryAsync();
}
