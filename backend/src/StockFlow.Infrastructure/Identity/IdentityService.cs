using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;

namespace StockFlow.Infrastructure.Identity;

public class IdentityService : IIdentityService
{
    private readonly UserManager<User> _userManager;
    private readonly IRefreshTokenService? _refreshTokenService;

    public IdentityService(UserManager<User> userManager, IRefreshTokenService? refreshTokenService = null)
    {
        _userManager = userManager;
        _refreshTokenService = refreshTokenService;
    }

    public async Task<Result<IdentityUserDto>> CreateUserAsync(
        string email,
        string fullName,
        string password,
        string defaultRole = "Customer",
        string? phoneNumber = null)
    {
        var existingUser = await _userManager.FindByEmailAsync(email);
        if (existingUser != null)
            return Error.Conflict("Auth.EmailExists", "Email này đã được sử dụng.");

        if (!string.IsNullOrWhiteSpace(phoneNumber))
        {
            var phoneExists = await _userManager.Users.AnyAsync(u => u.PhoneNumber == phoneNumber);
            if (phoneExists)
                return Error.Conflict("Auth.PhoneExists", "Số điện thoại này đã được sử dụng.");
        }

        var user = new User
        {
            Email = email,
            UserName = email,
            FullName = fullName,
            PhoneNumber = string.IsNullOrWhiteSpace(phoneNumber) ? null : phoneNumber.Trim()
        };

        var result = await _userManager.CreateAsync(user, password);
        if (!result.Succeeded)
            return Error.Validation("Auth.RegistrationFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(user, defaultRole);

        var roles = await _userManager.GetRolesAsync(user);

        return new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, false, roles, user.PhoneNumber, user.SecurityStamp);
    }

    public async Task<Result<IdentityUserDto>> ValidateCredentialsAsync(string identifier, string password)
    {
        User? user;
        var trimmed = identifier.Trim();

        if (trimmed.Contains('@'))
        {
            user = await _userManager.FindByEmailAsync(trimmed);
        }
        else
        {
            user = await _userManager.Users.FirstOrDefaultAsync(u => u.PhoneNumber == trimmed || u.UserName == trimmed);
        }

        if (user == null || !user.IsActive)
            return Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác.");

        if (await _userManager.IsLockedOutAsync(user))
            return Error.Conflict("Auth.LockedOut", "Tài khoản của bạn tạm thời bị khóa do nhập sai mật khẩu quá nhiều lần.");

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, password);
        if (!isPasswordValid)
        {
            await _userManager.AccessFailedAsync(user);
            return Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác.");
        }

        await _userManager.ResetAccessFailedCountAsync(user);
        var roles = await _userManager.GetRolesAsync(user);

        return new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, false, roles, user.PhoneNumber, user.SecurityStamp);
    }

    public async Task<Result<IdentityUserDto>> GetUserByIdAsync(Guid userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || !user.IsActive)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản hoặc tài khoản không khả dụng.");

        var isLocked = await _userManager.IsLockedOutAsync(user);
        var roles = await _userManager.GetRolesAsync(user);

        return new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, isLocked, roles, user.PhoneNumber, user.SecurityStamp);
    }

    public async Task<Result<IdentityUserDto>> GetUserByEmailAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null || !user.IsActive)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản hoặc tài khoản không khả dụng.");

        var isLocked = await _userManager.IsLockedOutAsync(user);
        var roles = await _userManager.GetRolesAsync(user);

        return new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, isLocked, roles, user.PhoneNumber, user.SecurityStamp);
    }

    public async Task<Result<IdentityUserDto>> GetUserByEmailIncludingInactiveAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản.");

        var isLocked = await _userManager.IsLockedOutAsync(user);
        var roles = await _userManager.GetRolesAsync(user);

        return new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, isLocked, roles, user.PhoneNumber, user.SecurityStamp);
    }

    public async Task<Result<string>> GeneratePasswordResetTokenAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản này.");

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        return token;
    }

    public async Task<Result> ResetPasswordAsync(string email, string token, string newPassword)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản này.");

        var result = await _userManager.ResetPasswordAsync(user, token, newPassword);
        if (!result.Succeeded)
            return Error.Validation("Auth.ResetFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        // Cập nhật Security Stamp để vô hiệu hóa các token/session cũ
        await _userManager.UpdateSecurityStampAsync(user);

        return Result.Success();
    }

    public async Task<Result> ChangePasswordAsync(Guid userId, string currentPassword, string newPassword)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản này.");

        var result = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        if (!result.Succeeded)
            return Error.Validation("Auth.ChangeFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        // Cập nhật Security Stamp để vô hiệu hóa các token/session cũ
        await _userManager.UpdateSecurityStampAsync(user);

        return Result.Success();
    }

    public async Task<Result<(IdentityUserDto User, bool IsNewUser)>> GetOrCreateExternalUserAsync(
        string provider,
        string providerKey,
        string email,
        string fullName)
    {
        // 1. Kiểm tra tài khoản đã tồn tại theo email hoặc provider login
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
        {
            user = await _userManager.FindByLoginAsync(provider, providerKey);
        }

        if (user != null)
        {
            if (!user.IsActive)
                return Error.NotFound("Auth.UserNotFound", "Tài khoản không khả dụng.");

            if (await _userManager.IsLockedOutAsync(user))
                return Error.Conflict("Auth.LockedOut", "Tài khoản của bạn tạm thời bị khóa.");

            // Đảm bảo liên kết provider login
            var logins = await _userManager.GetLoginsAsync(user);
            if (!logins.Any(l => l.LoginProvider == provider && l.ProviderKey == providerKey))
            {
                await _userManager.AddLoginAsync(user, new UserLoginInfo(provider, providerKey, provider));
            }

            if (!user.EmailConfirmed)
            {
                // Chống pre-account-takeover: vô hiệu hóa mật khẩu local & phiên cũ chưa xác minh trước khi tin tưởng OAuth
                if (await _userManager.HasPasswordAsync(user))
                {
                    await _userManager.RemovePasswordAsync(user);
                }
                user.RefreshToken = null;
                user.RefreshTokenExpiryTime = null;
                user.EmailConfirmed = true;
                await _userManager.UpdateSecurityStampAsync(user);
                await _userManager.UpdateAsync(user);
                if (_refreshTokenService != null)
                {
                    await _refreshTokenService.RevokeRefreshTokenAsync(user.Id, null);
                }
            }

            var roles = await _userManager.GetRolesAsync(user);
            var userDto = new IdentityUserDto(user.Id, user.Email!, user.FullName, user.IsActive, false, roles, user.PhoneNumber, user.SecurityStamp);
            return (userDto, false);
        }

        // 2. Người dùng mới -> Khởi tạo User với quyền Customer
        var newUser = new User
        {
            Email = email,
            UserName = email,
            FullName = fullName,
            EmailConfirmed = true,
            IsActive = true
        };

        var createResult = await _userManager.CreateAsync(newUser);
        if (!createResult.Succeeded)
        {
            return Error.Validation("Auth.RegistrationFailed", string.Join("; ", createResult.Errors.Select(e => e.Description)));
        }

        await _userManager.AddLoginAsync(newUser, new UserLoginInfo(provider, providerKey, provider));
        await _userManager.AddToRoleAsync(newUser, "Customer");

        var newRoles = await _userManager.GetRolesAsync(newUser);
        var newUserDto = new IdentityUserDto(newUser.Id, newUser.Email!, newUser.FullName, newUser.IsActive, false, newRoles, newUser.PhoneNumber, newUser.SecurityStamp);

        return (newUserDto, true);
    }

    public async Task<IReadOnlyList<Guid>> GetUserIdsInRoleAsync(string roleName)
    {
        var users = await _userManager.GetUsersInRoleAsync(roleName);
        return users.Select(u => u.Id).ToList();
    }

    public async Task<IReadOnlyList<IdentityUserDto>> GetUsersInRoleAsync(string roleName)
    {
        var users = await _userManager.GetUsersInRoleAsync(roleName);
        var result = new List<IdentityUserDto>(users.Count);

        foreach (var user in users.OrderByDescending(u => u.CreatedAt))
        {
            var isLocked = await _userManager.IsLockedOutAsync(user);
            var roles = await _userManager.GetRolesAsync(user);
            result.Add(new IdentityUserDto(
                user.Id,
                user.Email ?? string.Empty,
                user.FullName,
                user.IsActive,
                isLocked,
                roles,
                user.PhoneNumber));
        }

        return result;
    }
}
