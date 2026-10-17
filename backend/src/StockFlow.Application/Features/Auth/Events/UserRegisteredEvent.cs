using MediatR;

namespace StockFlow.Application.Features.Auth.Events;

/// <summary>
/// Sự kiện phát ra khi một tài khoản người dùng được khởi tạo thành công.
/// Module Customers sẽ lắng nghe sự kiện này để tự động tạo bản ghi Customer tương ứng.
/// </summary>
public record UserRegisteredEvent(
    Guid UserId,
    string Email,
    string FullName,
    string? PhoneNumber,
    string Role
) : INotification;
