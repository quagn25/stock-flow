using StockFlow.Application.Common.Models;

namespace StockFlow.Application.Abstractions.Identity;

public record IdentityUserDto(
    Guid Id,
    string Email,
    string FullName,
    bool IsActive,
    bool IsLockedOut,
    IList<string> Roles,
    string? PhoneNumber = null,
    string? SecurityStamp = null);

public interface IIdentityService
{
    Task<Result<IdentityUserDto>> CreateUserAsync(string email, string fullName, string password, string defaultRole = "Customer", string? phoneNumber = null);
    Task<Result<IdentityUserDto>> ValidateCredentialsAsync(string identifier, string password);
    Task<Result<IdentityUserDto>> GetUserByIdAsync(Guid userId);
    Task<Result<IdentityUserDto>> GetUserByEmailAsync(string email);
    Task<Result<IdentityUserDto>> GetUserByEmailIncludingInactiveAsync(string email) => GetUserByEmailAsync(email);
    Task<Result<string>> GeneratePasswordResetTokenAsync(string email);
    Task<Result> ResetPasswordAsync(string email, string token, string newPassword);
    Task<Result> ChangePasswordAsync(Guid userId, string currentPassword, string newPassword);
    Task<Result<(IdentityUserDto User, bool IsNewUser)>> GetOrCreateExternalUserAsync(
        string provider,
        string providerKey,
        string email,
        string fullName);
    Task<IReadOnlyList<Guid>> GetUserIdsInRoleAsync(string roleName);
    Task<IReadOnlyList<IdentityUserDto>> GetUsersInRoleAsync(string roleName);
}
