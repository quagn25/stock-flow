using MediatR;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.PurchaseOrders.Events;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class POReceivedNotificationHandler : INotificationHandler<POReceivedEvent>
{
    private readonly INotificationService _notificationService;
    private readonly IIdentityService _identityService;

    public POReceivedNotificationHandler(
        INotificationService notificationService,
        IIdentityService identityService)
    {
        _notificationService = notificationService;
        _identityService = identityService;
    }

    public async Task Handle(POReceivedEvent notification, CancellationToken ct)
    {
        var po = notification.PurchaseOrder;
        var adminIds = await _identityService.GetUserIdsInRoleAsync("Admin");

        var recipientIds = new HashSet<Guid>(adminIds);
        if (po.CreatedByUserId != Guid.Empty)
        {
            recipientIds.Add(po.CreatedByUserId);
        }

        foreach (var recipientUserId in recipientIds)
        {
            await _notificationService.CreateAsync(
                recipientUserId: recipientUserId,
                type: NotificationType.PurchaseOrderReceived,
                title: "Nhập hàng hoàn tất",
                message: $"Đơn nhập hàng #{po.POCode} đã được nhận và cập nhật vào tồn kho.",
                resourceUrl: $"/admin/purchase-orders/{po.Id}",
                relatedEntityId: po.Id,
                ct: ct);
        }
    }
}
