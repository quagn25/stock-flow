using MediatR;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.EventHandlers;

/// <summary>
/// Handler xử lý khi có thông báo thanh toán thành công.
/// Tuân thủ nguyên tắc SOLID (SRP, DIP): Module Orders tự quản lý quy trình chuyển đổi trạng thái
/// và trừ tồn kho mà không phụ thuộc trực tiếp vào PaymentService.
/// </summary>
public class PaymentCompletedEventHandler : INotificationHandler<PaymentCompletedEvent>
{
    private readonly IOrderRepository _orderRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMediator _mediator;
    private readonly ILogger<PaymentCompletedEventHandler> _logger;

    public PaymentCompletedEventHandler(
        IOrderRepository orderRepository,
        IUnitOfWork unitOfWork,
        IMediator mediator,
        ILogger<PaymentCompletedEventHandler> logger)
    {
        _orderRepository = orderRepository;
        _unitOfWork = unitOfWork;
        _mediator = mediator;
        _logger = logger;
    }

    public async Task Handle(PaymentCompletedEvent notification, CancellationToken cancellationToken)
    {
        var order = await _orderRepository.GetByIdWithDetailsAsync(notification.OrderId);
        if (order == null)
        {
            _logger.LogWarning("PaymentCompletedEvent: Không tìm thấy đơn hàng ID {OrderId}.", notification.OrderId);
            return;
        }

        // Idempotency: Chỉ tự động confirm đơn hàng khi đang ở trạng thái Pending
        if (order.Status == OrderStatus.Pending)
        {
            _logger.LogInformation("PaymentCompletedEvent: Tự động chuyển đơn hàng {OrderCode} sang Confirmed sau khi thanh toán thành công.", order.OrderCode);

            order.Confirm();

            var operatorUserId = notification.PerformedByUserId ?? Guid.Empty;
            
            // Kích hoạt trừ tồn kho và ghi nhận giao dịch bán hàng qua OrderConfirmedEvent
            await _mediator.Publish(new OrderConfirmedEvent(order, operatorUserId), cancellationToken);

            _orderRepository.Update(order);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }
    }
}
