
using AutoMapper;

using FluentValidation;

using MediatR;

using Microsoft.Extensions.Logging;

using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Payments.Services;

public class PaymentService : IPaymentService
{
    private readonly IPaymentRepository _paymentRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;
    private readonly IPaymentProviderFactory _providerFactory;
    private readonly IValidator<VerifyBankTransferRequest> _verifyBankTransferValidator;
    private readonly IValidator<MarkPaymentFailedRequest> _markFailedValidator;
    private readonly IValidator<RefundPaymentRequest> _refundValidator;
    private readonly IValidator<PaymentListQuery> _queryValidator;
    private readonly ILogger<PaymentService> _logger;
    private readonly IMediator? _mediator;

    public PaymentService(
        IPaymentRepository paymentRepository,
        IUnitOfWork unitOfWork,
        IMapper mapper,
        IPaymentProviderFactory providerFactory,
        IValidator<VerifyBankTransferRequest> verifyBankTransferValidator,
        IValidator<MarkPaymentFailedRequest> markFailedValidator,
        IValidator<RefundPaymentRequest> refundValidator,
        IValidator<PaymentListQuery> queryValidator,
        ILogger<PaymentService> logger,
        IMediator? mediator = null)
    {
        _paymentRepository = paymentRepository;
        _unitOfWork = unitOfWork;
        _mapper = mapper;
        _providerFactory = providerFactory;
        _verifyBankTransferValidator = verifyBankTransferValidator;
        _markFailedValidator = markFailedValidator;
        _refundValidator = refundValidator;
        _queryValidator = queryValidator;
        _logger = logger;
        _mediator = mediator;
    }

    public async Task<Result<PagedList<PaymentDto>>> GetPagedPaymentsAsync(PaymentListQuery query)
    {
        var validation = await _queryValidator.ValidateAsync(query);
        if (!validation.IsValid)
            return Error.Validation("Payment.ValidationFailed", validation.Errors.First().ErrorMessage);

        var pagedPayments = await _paymentRepository.GetPagedPaymentsAsync(query);
        var dtos = _mapper.Map<List<PaymentDto>>(pagedPayments.Items);

        return new PagedList<PaymentDto>(
            dtos,
            pagedPayments.Page,
            pagedPayments.PageSize,
            pagedPayments.TotalCount);
    }

    public async Task<Result<PaymentDto>> GetPaymentByIdAsync(long id)
    {
        var payment = await _paymentRepository.GetByIdWithDetailsAsync(id);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<List<PaymentEventDto>>> GetPaymentHistoryAsync(long paymentId)
    {
        var payment = await _paymentRepository.GetByIdAsync(paymentId);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        var events = await _paymentRepository.GetEventsByPaymentIdAsync(paymentId);
        return _mapper.Map<List<PaymentEventDto>>(events);
    }

    public async Task<Result<PaymentDto>> ConfirmCodPaymentAsync(long paymentId, Guid adminUserId, ConfirmCodRequest request)
    {
        var payment = await _paymentRepository.GetByIdWithDetailsAsync(paymentId);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        if (payment.Method != PaymentMethod.COD)
            return Error.Validation("Payment.InvalidMethod", "Chỉ thanh toán COD mới có thể xác nhận thu tiền trực tiếp.");

        if (payment.Status != PaymentStatus.Pending)
            return Error.Validation("Payment.InvalidStatus", $"Không thể xác nhận thanh toán khi trạng thái hiện tại là {payment.Status}.");
        if (payment.Order != null && payment.Order.Status == OrderStatus.Cancelled)
            return Error.Validation("Payment.OrderCancelled", "Không thể xác nhận thu tiền cho đơn hàng đã bị hủy.");
        var prevStatus = payment.Status;
        payment.MarkAsPaid(transactionCode: null);

        var paymentEvent = new PaymentEvent(
            paymentId: payment.Id,
            eventType: PaymentEventType.Paid,
            previousStatus: prevStatus,
            newStatus: payment.Status,
            amount: payment.Amount,
            provider: "COD",
            referenceCode: request.Note,
            performedByUserId: adminUserId,
            occurredAt: DateTime.UtcNow);

        await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await _paymentRepository.AddEventAsync(paymentEvent);
            await _unitOfWork.SaveChangesAsync(ct);

            if (_mediator != null)
            {
                await _mediator.Publish(new PaymentCompletedEvent(payment.OrderId, payment.Id, payment.Amount, adminUserId), ct);
            }

            return true;
        });

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<PaymentDto>> VerifyBankTransferPaymentAsync(long paymentId, Guid adminUserId, VerifyBankTransferRequest request)
    {
        var validation = await _verifyBankTransferValidator.ValidateAsync(request);
        if (!validation.IsValid)
            return Error.Validation("Payment.ValidationFailed", validation.Errors.First().ErrorMessage);

        var payment = await _paymentRepository.GetByIdWithDetailsAsync(paymentId);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        if (payment.Method != PaymentMethod.BankTransfer)
            return Error.Validation("Payment.InvalidMethod", "Chỉ thanh toán Chuyển khoản ngân hàng mới có thể đối soát.");
        if (payment.Order != null && payment.Order.Status == OrderStatus.Cancelled)
            return Error.Validation("Payment.OrderCancelled", "Không thể đối soát thanh toán cho đơn hàng đã bị hủy.");
        if (payment.Status != PaymentStatus.Pending)
            return Error.Validation("Payment.InvalidStatus", $"Không thể đối soát khi trạng thái thanh toán là {payment.Status}.");

        if (request.ReceivedAmount != payment.Amount)
            return Error.Validation("Payment.AmountMismatch", $"Số tiền đối soát ({request.ReceivedAmount:N0}đ) không khớp với số tiền đơn hàng ({payment.Amount:N0}đ).");

        var existingWithCode = await _paymentRepository.GetByTransactionCodeAsync(request.TransactionCode.Trim());
        if (existingWithCode != null && existingWithCode.Id != payment.Id)
            return Error.Conflict("Payment.DuplicateTransactionCode", $"Mã giao dịch '{request.TransactionCode}' đã được sử dụng cho một thanh toán khác.");

        var prevStatus = payment.Status;
        payment.MarkAsPaid(request.TransactionCode.Trim());

        var paymentEvent = new PaymentEvent(
            paymentId: payment.Id,
            eventType: PaymentEventType.Paid,
            previousStatus: prevStatus,
            newStatus: payment.Status,
            amount: payment.Amount,
            provider: "BankTransfer",
            referenceCode: request.TransactionCode.Trim(),
            performedByUserId: adminUserId,
            occurredAt: DateTime.UtcNow);

        await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await _paymentRepository.AddEventAsync(paymentEvent);
            await _unitOfWork.SaveChangesAsync(ct);

            if (_mediator != null)
            {
                await _mediator.Publish(new PaymentCompletedEvent(payment.OrderId, payment.Id, payment.Amount, adminUserId), ct);
            }

            return true;
        });

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<PaymentDto>> MarkPaymentFailedAsync(long paymentId, Guid? adminUserId, MarkPaymentFailedRequest request)
    {
        var validation = await _markFailedValidator.ValidateAsync(request);
        if (!validation.IsValid)
            return Error.Validation("Payment.ValidationFailed", validation.Errors.First().ErrorMessage);

        var payment = await _paymentRepository.GetByIdWithDetailsAsync(paymentId);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        if (payment.Status != PaymentStatus.Pending)
            return Error.Validation("Payment.InvalidStatus", $"Không thể đánh dấu thất bại khi trạng thái thanh toán là {payment.Status}.");

        var prevStatus = payment.Status;
        payment.MarkAsFailed(request.Reason.Trim());

        var paymentEvent = new PaymentEvent(
            paymentId: payment.Id,
            eventType: PaymentEventType.Failed,
            previousStatus: prevStatus,
            newStatus: payment.Status,
            amount: payment.Amount,
            provider: payment.Method.ToString(),
            failureReason: request.Reason.Trim(),
            performedByUserId: adminUserId,
            occurredAt: DateTime.UtcNow);

        await _paymentRepository.AddEventAsync(paymentEvent);
        await _unitOfWork.SaveChangesAsync();

        if (_mediator != null)
        {
            await _mediator.Publish(new PaymentFailedEvent(payment.OrderId, payment.Id, payment.Amount, request.Reason.Trim(), adminUserId));
        }

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<PaymentDto>> RefundPaymentAsync(long paymentId, Guid adminUserId, RefundPaymentRequest request)
    {
        var validation = await _refundValidator.ValidateAsync(request);
        if (!validation.IsValid)
            return Error.Validation("Payment.ValidationFailed", validation.Errors.First().ErrorMessage);

        var payment = await _paymentRepository.GetByIdWithDetailsAsync(paymentId);
        if (payment == null)
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán.");

        if (payment.Status != PaymentStatus.Paid)
            return Error.Validation("Payment.InvalidStatus", $"Chỉ có thể hoàn tiền khi đơn đã thanh toán thành công (Paid). Trạng thái hiện tại: {payment.Status}.");

        var prevStatus = payment.Status;
        payment.MarkAsRefunded(request.RefundReference.Trim());

        var paymentEvent = new PaymentEvent(
            paymentId: payment.Id,
            eventType: PaymentEventType.Refunded,
            previousStatus: prevStatus,
            newStatus: payment.Status,
            amount: payment.Amount,
            provider: payment.Method.ToString(),
            referenceCode: request.RefundReference.Trim(),
            failureReason: request.Reason.Trim(),
            performedByUserId: adminUserId,
            occurredAt: DateTime.UtcNow);

        await _paymentRepository.AddEventAsync(paymentEvent);
        await _unitOfWork.SaveChangesAsync();

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<PaymentDto>> ProcessWebhookAsync(string provider, PaymentWebhookPayload payload, CancellationToken ct = default)
    {
        IPaymentGatewayProvider gatewayProvider;
        try
        {
            gatewayProvider = _providerFactory.GetProvider(provider);
        }
        catch (NotSupportedException)
        {
            return Error.Validation("Payment.UnsupportedProvider", $"Cổng thanh toán '{provider}' không được hỗ trợ.");
        }

        var webhookResult = await gatewayProvider.VerifyAndParseWebhookAsync(payload, ct);
        if (!webhookResult.IsValidSignature)
        {
            _logger.LogWarning("Webhook signature verification failed for provider: {Provider}", provider);
            return Error.Validation("Payment.InvalidSignature", "Chữ ký số xác thực webhook không hợp lệ.");
        }

        Payment? payment = null;
        if (webhookResult.OrderId.HasValue)
        {
            payment = await _paymentRepository.GetByOrderIdAsync(webhookResult.OrderId.Value);
        }
        if (payment == null && !string.IsNullOrWhiteSpace(webhookResult.OrderCode))
        {
            payment = await _paymentRepository.GetByOrderCodeAsync(webhookResult.OrderCode);
        }

        if (payment == null && !string.IsNullOrWhiteSpace(webhookResult.TransactionCode))
        {
            payment = await _paymentRepository.GetByTransactionCodeAsync(webhookResult.TransactionCode);
        }

        if (payment == null)
        {
            _logger.LogWarning("Payment not found for webhook from provider {Provider}. OrderId: {OrderId}, OrderCode: {OrderCode}, TransactionCode: {TransactionCode}",
                provider, webhookResult.OrderId, webhookResult.OrderCode, webhookResult.TransactionCode);
            return Error.NotFound("Payment.NotFound", "Không tìm thấy thông tin thanh toán cho đơn hàng tương ứng.");
        }

        // Provider boundary check
        if (payment.Method != gatewayProvider.Method)
        {
            return Error.Validation("Payment.ProviderMismatch", $"Phương thức thanh toán đơn hàng ({payment.Method}) không khớp với cổng thanh toán ({gatewayProvider.Method}).");
        }

        // Amount check: reject missing/zero/negative or mismatched amounts
        if (webhookResult.Amount <= 0 || webhookResult.Amount != payment.Amount)
        {
            _logger.LogWarning("Webhook amount {Amount} differs from expected payment amount {Expected}", webhookResult.Amount, payment.Amount);
            return Error.Validation("Payment.AmountMismatch", "Số tiền callback không khớp với số tiền đơn hàng.");
        }

        // Guard terminal / incompatible statuses
        if (payment.Status == PaymentStatus.Refunded)
        {
            return Error.Validation("Payment.AlreadyRefunded", "Thanh toán này đã được hoàn tiền, không thể cập nhật lại.");
        }

        if (payment.Order != null && payment.Order.Status == OrderStatus.Cancelled && webhookResult.IsSuccess)
        {
            return Error.Validation("Payment.OrderCancelled", "Không thể ghi nhận thanh toán thành công cho đơn hàng đã hủy.");
        }

        // Idempotency: callback lặp lại không tạo event / payment change lần hai
        if (payment.Status == PaymentStatus.Paid && webhookResult.IsSuccess)
        {
            _logger.LogInformation("Webhook idempotency: Payment {PaymentId} is already marked as Paid", payment.Id);
            return _mapper.Map<PaymentDto>(payment);
        }

        if (payment.Status == PaymentStatus.Paid && !webhookResult.IsSuccess)
        {
            return Error.Validation("Payment.AlreadyPaid", "Đơn hàng đã thanh toán thành công, từ chối cập nhật thất bại.");
        }

        if (payment.Status == PaymentStatus.Failed && !webhookResult.IsSuccess)
        {
            _logger.LogInformation("Webhook idempotency: Payment {PaymentId} is already marked as Failed", payment.Id);
            return _mapper.Map<PaymentDto>(payment);
        }

        var prevStatus = payment.Status;

        if (webhookResult.IsSuccess)
        {
            var txCode = webhookResult.TransactionCode ?? $"{provider.ToUpperInvariant()}-{DateTime.UtcNow.Ticks}";

            if (prevStatus == PaymentStatus.Failed)
            {
                _logger.LogWarning("Payment {PaymentId} was previously Failed. Transitioning to Paid with audit reconciliation note", payment.Id);
                payment.MarkAsPaidFromFailed(txCode, "Recovered from Failed via webhook confirmation");
            }
            else
            {
                payment.MarkAsPaid(txCode);
            }

            var paymentEvent = new PaymentEvent(
                paymentId: payment.Id,
                eventType: PaymentEventType.Paid,
                previousStatus: prevStatus,
                newStatus: payment.Status,
                amount: payment.Amount,
                provider: gatewayProvider.ProviderName,
                referenceCode: txCode,
                payloadHash: webhookResult.PayloadHash,
                failureReason: prevStatus == PaymentStatus.Failed ? "Recovered via webhook callback after prior failure (Đối soát tự động)" : null,
                occurredAt: DateTime.UtcNow);

            await _paymentRepository.AddEventAsync(paymentEvent);
        }
        else
        {
            var failureReason = webhookResult.ErrorMessage ?? "Thanh toán qua cổng bị từ chối hoặc thất bại.";
            payment.MarkAsFailed(failureReason);

            var paymentEvent = new PaymentEvent(
                paymentId: payment.Id,
                eventType: PaymentEventType.Failed,
                previousStatus: prevStatus,
                newStatus: payment.Status,
                amount: payment.Amount,
                provider: gatewayProvider.ProviderName,
                referenceCode: webhookResult.TransactionCode,
                payloadHash: webhookResult.PayloadHash,
                failureReason: failureReason,
                occurredAt: DateTime.UtcNow);

            await _paymentRepository.AddEventAsync(paymentEvent);
        }

        await _unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            await _unitOfWork.SaveChangesAsync(token);
            return true;
        }, ct);

        if (_mediator != null)
        {
            if (webhookResult.IsSuccess)
            {
                try
                {
                    await _mediator.Publish(new PaymentCompletedEvent(payment.OrderId, payment.Id, payment.Amount, null), ct);
                }
                catch (Exception ex)
                {
                    // Thanh toán đã được commit Paid — không rollback thanh toán hợp lệ nếu bước xuất kho lỗi
                    _logger.LogError(ex,
                        "Payment {PaymentId} (Order {OrderId}) đã xác nhận Paid nhưng bước tự động xác nhận/xuất kho gặp lỗi. Cần xử lý thủ công hoặc hoàn tiền.",
                        payment.Id, payment.OrderId);
                }
            }
            else
            {
                var failureReason = webhookResult.ErrorMessage ?? "Thanh toán qua cổng bị từ chối hoặc thất bại.";
                await _mediator.Publish(new PaymentFailedEvent(payment.OrderId, payment.Id, payment.Amount, failureReason, null), ct);
            }
        }

        return _mapper.Map<PaymentDto>(payment);
    }

    public async Task<Result<PaymentSummaryDto>> GetPaymentSummaryAsync()
    {
        var summary = await _paymentRepository.GetSummaryAsync();
        return summary;
    }
}
