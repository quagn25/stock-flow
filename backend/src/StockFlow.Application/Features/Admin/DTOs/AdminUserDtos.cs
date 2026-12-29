using System.Text.Json.Serialization;

namespace StockFlow.Application.Features.Admin.DTOs;

public sealed class AdminUserListQuery
{
    public string? Search { get; set; }
    public string? Role { get; set; }
    public bool? IsActive { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string SortBy { get; set; } = "createdAt";
    public string SortDirection { get; set; } = "desc";
}

public sealed record AdminUserListItemDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAt,
    bool IsLockedOut = false,
    DateTimeOffset? LockoutEnd = null);

public sealed record AdminUserDetailDto(
    Guid Id,
    string FullName,
    string Email,
    string? PhoneNumber,
    string Role,
    IReadOnlyList<string> Roles,
    bool IsActive,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    int? CustomerId,
    string? CustomerCode,
    bool IsLockedOut = false,
    DateTimeOffset? LockoutEnd = null,
    int AccessFailedCount = 0);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateAdminUserProfileRequest(
    string FullName,
    string? PhoneNumber,
    string? Email = null);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateAdminUserStatusRequest(
    bool IsActive);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateAdminUserLockoutRequest(
    string Action,
    string? Duration = null);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateAdminUserRoleRequest(
    string Role);

public sealed record AdminResetPasswordResponse(
    string TemporaryPassword,
    bool Unlocked);
