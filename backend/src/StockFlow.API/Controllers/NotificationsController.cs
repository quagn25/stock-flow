using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Notifications.DTOs;
using StockFlow.Application.Features.Notifications.Services;
using System.Security.Claims;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    private Guid GetUserId()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
        {
            throw new UnauthorizedAccessException("User ID is missing or invalid in token.");
        }
        return userId;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyNotifications(
        [FromQuery] NotificationListQuery query, CancellationToken ct)
    {
        var result = await _notificationService.GetMyNotificationsAsync(GetUserId(), query, ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpGet("unread-count")]
    public async Task<IActionResult> GetUnreadCount(CancellationToken ct)
    {
        var result = await _notificationService.GetMyUnreadCountAsync(GetUserId(), ct);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpPatch("{id:long}/read")]
    public async Task<IActionResult> MarkAsRead(long id, CancellationToken ct)
    {
        var result = await _notificationService.MarkAsReadAsync(GetUserId(), id, ct);
        return result.IsSuccess ? NoContent() : NotFound(result.Error);
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken ct)
    {
        var result = await _notificationService.MarkAllAsReadAsync(GetUserId(), ct);
        return result.IsSuccess ? NoContent() : BadRequest(result.Error);
    }
}
