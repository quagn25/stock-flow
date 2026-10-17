using MediatR;

namespace StockFlow.Application.Features.Payments.Events;

/// <summary>
/// Domain Event được phát ra khi một khoản thanh toán được xác nhận thành công (Paid)
/// thông qua Webhook cổng thanh toán (VNPay, MoMo) hoặc đối soát thủ công (COD, Chuyển khoản).
/// Áp dụng Observer / Publish-Subscribe Pattern để module Orders lắng nghe và cập nhật đơn hàng
/// mà không làm vi phạm Single Responsibility Principle của PaymentService.
/// </summary>
public record PaymentCompletedEvent(
    long OrderId,
    long PaymentId,
    decimal Amount,
    Guid? PerformedByUserId = null
) : INotification;
