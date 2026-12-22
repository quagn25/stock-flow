namespace StockFlow.Application.Features.Admin.DTOs;

public record CreateStaffRequest(
    string FullName,
    string Email,
    string Password,
    string? PhoneNumber = null);

public record StaffAccountDto(
    Guid Id,
    string FullName,
    string Email,
    string? PhoneNumber,
    bool IsActive,
    bool IsLockedOut,
    IList<string> Roles);
