using MediatR;

namespace StockFlow.Application.Features.Inventory.Events;

public record LowStockAlertEvent(
    int ProductId,
    string ProductName,
    int CurrentQuantity,
    int MinimumStock
) : INotification;
