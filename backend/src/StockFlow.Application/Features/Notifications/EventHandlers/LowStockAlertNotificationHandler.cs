using MediatR;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Features.Inventory.Events;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Notifications.EventHandlers;

public class LowStockAlertNotificationHandler : INotificationHandler<LowStockAlertEvent>
{
    private readonly INotificationService _notificationService;
    private readonly IIdentityService _identityService;

    public LowStockAlertNotificationHandler(
        INotificationService notificationService,
        IIdentityService identityService)
    {
        _notificationService = notificationService;
        _identityService = identityService;
    }

    public async Task Handle(LowStockAlertEvent notification, CancellationToken ct)
    {
        var adminIds = await _identityService.GetUserIdsInRoleAsync("Admin");
        var staffIds = await _identityService.GetUserIdsInRoleAsync("Staff");

        var recipientIds = adminIds.Concat(staffIds).Distinct().ToList();

        foreach (var recipientUserId in recipientIds)
        {
            await _notificationService.CreateAsync(
                recipientUserId: recipientUserId,
                type: NotificationType.LowStockAlert,
                title: "Cảnh báo tồn kho thấp",
                message: $"Sản phẩm '{notification.ProductName}' (ID: {notification.ProductId}) sắp hết hàng. Hiện còn {notification.CurrentQuantity} (mức tối thiểu: {notification.MinimumStock}).",
                resourceUrl: "/admin/inventory",
                relatedEntityId: notification.ProductId,
                ct: ct,
                saveChanges: false);
        }
    }
}
