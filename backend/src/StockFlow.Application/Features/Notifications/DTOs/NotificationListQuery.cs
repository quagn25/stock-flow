namespace StockFlow.Application.Features.Notifications.DTOs;

public class NotificationListQuery
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public bool? IsRead { get; set; }
}
