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
    DateTime CreatedAt);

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
    string? CustomerCode);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateAdminUserProfileRequest(
    string FullName,
    string? PhoneNumber,
    string? Email = null);
