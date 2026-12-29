using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Admin.DTOs;
using StockFlow.Application.Features.Admin.Services;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure.Identity;

public sealed class AdminUserService : IAdminUserService
{
    private readonly AppDbContext _dbContext;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IRefreshTokenService? _refreshTokenService;
    private readonly UserManager<User>? _userManager;

    public AdminUserService(
        AppDbContext dbContext,
        IUnitOfWork unitOfWork,
        IRefreshTokenService? refreshTokenService = null,
        UserManager<User>? userManager = null)
    {
        _dbContext = dbContext;
        _unitOfWork = unitOfWork;
        _refreshTokenService = refreshTokenService;
        _userManager = userManager;
    }

    public async Task<Result<PagedList<AdminUserListItemDto>>> GetUsersAsync(
        AdminUserListQuery query,
        CancellationToken cancellationToken = default)
    {
        var usersQuery = _dbContext.Users.AsNoTracking();

        if (query.IsActive.HasValue)
        {
            usersQuery = usersQuery.Where(u => u.IsActive == query.IsActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var keyword = query.Search.Trim().ToLower();
            usersQuery = usersQuery.Where(u =>
                u.FullName.ToLower().Contains(keyword) ||
                (u.Email != null && u.Email.ToLower().Contains(keyword)));
        }

        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            var normalizedRole = query.Role.Trim().ToLower();
            usersQuery = usersQuery.Where(u =>
                u.UserRoles.Any(ur => ur.Role.Name != null && ur.Role.Name.ToLower() == normalizedRole));
        }

        var sortBy = query.SortBy?.Trim().ToLowerInvariant() ?? "createdat";
        var isAscending = string.Equals(query.SortDirection?.Trim(), "asc", StringComparison.OrdinalIgnoreCase);

        usersQuery = (sortBy, isAscending) switch
        {
            ("fullname", true) => usersQuery.OrderBy(u => u.FullName).ThenBy(u => u.Id),
            ("fullname", false) => usersQuery.OrderByDescending(u => u.FullName).ThenBy(u => u.Id),
            (_, true) => usersQuery.OrderBy(u => u.CreatedAt).ThenBy(u => u.Id),
            _ => usersQuery.OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id)
        };

        var totalCount = await usersQuery.CountAsync(cancellationToken);

        var now = DateTimeOffset.UtcNow;

        var pageUsers = await usersQuery
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                Email = u.Email ?? string.Empty,
                u.IsActive,
                u.CreatedAt,
                u.LockoutEnabled,
                u.LockoutEnd,
                Roles = u.UserRoles
                    .Select(ur => ur.Role.Name)
                    .Where(name => name != null)
                    .Select(name => name!)
                    .ToList()
            })
            .ToListAsync(cancellationToken);

        var items = pageUsers
            .Select(u => new AdminUserListItemDto(
                u.Id,
                u.FullName,
                u.Email,
                ResolvePrimaryRole(u.Roles),
                u.IsActive,
                u.CreatedAt,
                IsUserLockedOut(u.LockoutEnabled, u.LockoutEnd, now),
                u.LockoutEnd))
            .ToList();

        return new PagedList<AdminUserListItemDto>(items, query.Page, query.PageSize, totalCount);
    }

    public async Task<Result<AdminUserDetailDto>> GetUserByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var user = await _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == id)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                Email = u.Email ?? string.Empty,
                u.PhoneNumber,
                u.IsActive,
                u.CreatedAt,
                u.UpdatedAt,
                u.LockoutEnabled,
                u.LockoutEnd,
                u.AccessFailedCount,
                Roles = u.UserRoles
                    .Select(ur => ur.Role.Name)
                    .Where(name => name != null)
                    .Select(name => name!)
                    .ToList()
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (user is null)
        {
            return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
        }

        var customer = await _dbContext.Customers
            .AsNoTracking()
            .Where(c => c.UserId == id)
            .Select(c => new { c.Id, c.CustomerCode })
            .FirstOrDefaultAsync(cancellationToken);

        var orderedRoles = OrderRoles(user.Roles);
        var now = DateTimeOffset.UtcNow;

        return new AdminUserDetailDto(
            user.Id,
            user.FullName,
            user.Email,
            user.PhoneNumber,
            ResolvePrimaryRole(orderedRoles),
            orderedRoles,
            user.IsActive,
            user.CreatedAt,
            user.UpdatedAt,
            customer?.Id,
            customer?.CustomerCode,
            IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now),
            user.LockoutEnd,
            user.AccessFailedCount);
    }

    public async Task<Result<AdminUserDetailDto>> UpdateUserProfileAsync(
        Guid id,
        UpdateAdminUserProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        var trimmedFullName = request.FullName.Trim();
        var normalizedPhone = string.IsNullOrWhiteSpace(request.PhoneNumber)
            ? null
            : request.PhoneNumber.Trim();
        var requestedEmail = string.IsNullOrWhiteSpace(request.Email)
            ? null
            : request.Email.Trim();

        var emailChanged = false;

        var txResult = await _unitOfWork.ExecuteInTransactionAsync<Result<AdminUserDetailDto>>(async ct =>
        {
            var user = await _dbContext.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == id, ct);

            if (user is null)
            {
                return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
            }

            if (normalizedPhone is not null)
            {
                var phoneExists = await _dbContext.Users
                    .AnyAsync(u => u.Id != id && u.PhoneNumber == normalizedPhone, ct);
                if (phoneExists)
                {
                    return Error.Conflict(
                        "AdminUser.PhoneExists",
                        "Số điện thoại đã được sử dụng bởi người dùng khác.");
                }
            }

            if (requestedEmail is not null &&
                !string.Equals(requestedEmail, user.Email, StringComparison.OrdinalIgnoreCase))
            {
                var normalizedNewEmail = requestedEmail.ToUpperInvariant();
                var emailExists = await _dbContext.Users
                    .AnyAsync(u => u.Id != id &&
                        (u.NormalizedEmail == normalizedNewEmail || u.NormalizedUserName == normalizedNewEmail), ct);
                if (emailExists)
                {
                    return Error.Conflict(
                        "AdminUser.EmailExists",
                        "Email đã được sử dụng bởi người dùng khác.");
                }

                user.Email = requestedEmail;
                user.NormalizedEmail = normalizedNewEmail;
                user.UserName = requestedEmail;
                user.NormalizedUserName = normalizedNewEmail;
                user.EmailConfirmed = false;
                user.SecurityStamp = Guid.NewGuid().ToString();
                emailChanged = true;
            }

            user.FullName = trimmedFullName;
            user.PhoneNumber = normalizedPhone;
            user.UpdatedAt = DateTime.UtcNow;

            var customer = await _dbContext.Customers
                .FirstOrDefaultAsync(c => c.UserId == id, ct);
            if (customer is not null)
            {
                customer.UpdateProfile(trimmedFullName, normalizedPhone ?? string.Empty);
                if (emailChanged && requestedEmail is not null)
                {
                    customer.UpdateEmail(requestedEmail);
                }
            }

            try
            {
                await _unitOfWork.SaveChangesAsync(ct);
            }
            catch (DbUpdateException ex) when (IsDuplicatePhoneException(ex))
            {
                return Error.Conflict(
                    "AdminUser.PhoneExists",
                    "Số điện thoại đã được sử dụng bởi người dùng khác.");
            }
            catch (DbUpdateException ex) when (IsDuplicateEmailException(ex))
            {
                return Error.Conflict(
                    "AdminUser.EmailExists",
                    "Email đã được sử dụng bởi người dùng khác.");
            }

            var roles = user.UserRoles
                .Select(ur => ur.Role.Name)
                .Where(name => !string.IsNullOrWhiteSpace(name))
                .Select(name => name!)
                .ToList();
            var orderedRoles = OrderRoles(roles);
            var now = DateTimeOffset.UtcNow;

            return new AdminUserDetailDto(
                user.Id,
                user.FullName,
                user.Email ?? string.Empty,
                user.PhoneNumber,
                ResolvePrimaryRole(orderedRoles),
                orderedRoles,
                user.IsActive,
                user.CreatedAt,
                user.UpdatedAt,
                customer?.Id,
                customer?.CustomerCode,
                IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now),
                user.LockoutEnd,
                user.AccessFailedCount);
        }, cancellationToken);

        if (txResult.IsSuccess && emailChanged && _refreshTokenService is not null)
        {
            await _refreshTokenService.RevokeRefreshTokenAsync(id, null, cancellationToken);
        }

        return txResult;
    }

    public async Task<Result<AdminUserDetailDto>> UpdateUserStatusAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var shouldRevokeTokens = false;

        var txResult = await _unitOfWork.ExecuteInTransactionAsync<Result<AdminUserDetailDto>>(async ct =>
        {
            var user = await _dbContext.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == id, ct);

            if (user is null)
            {
                return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
            }

            if (!request.IsActive)
            {
                if (id == actorUserId)
                {
                    return Error.Conflict(
                        "Conflict.SelfActionNotAllowed",
                        "Bạn không thể tự vô hiệu hóa tài khoản của chính mình.");
                }

                if (await IsLastActiveAdminAsync(user, ct))
                {
                    return Error.Conflict(
                        "Conflict.LastActiveAdmin",
                        "Không thể vô hiệu hóa quản trị viên đang hoạt động cuối cùng.");
                }

                user.IsActive = false;
                user.SecurityStamp = Guid.NewGuid().ToString();
                shouldRevokeTokens = true;
            }
            else
            {
                user.IsActive = true;
            }

            user.UpdatedAt = DateTime.UtcNow;
            await _unitOfWork.SaveChangesAsync(ct);

            var customer = await _dbContext.Customers
                .AsNoTracking()
                .Where(c => c.UserId == id)
                .Select(c => new { c.Id, c.CustomerCode })
                .FirstOrDefaultAsync(ct);

            return MapDetailDto(user, customer?.Id, customer?.CustomerCode, DateTimeOffset.UtcNow);
        }, cancellationToken);

        if (txResult.IsSuccess && shouldRevokeTokens && _refreshTokenService is not null)
        {
            await _refreshTokenService.RevokeRefreshTokenAsync(id, null, cancellationToken);
        }

        return txResult;
    }

    public async Task<Result<AdminUserDetailDto>> UpdateUserLockoutAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserLockoutRequest request,
        CancellationToken cancellationToken = default)
    {
        var action = request.Action.Trim().ToLowerInvariant();
        var shouldRevokeTokens = false;

        var txResult = await _unitOfWork.ExecuteInTransactionAsync<Result<AdminUserDetailDto>>(async ct =>
        {
            var user = await _dbContext.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == id, ct);

            if (user is null)
            {
                return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
            }

            var now = DateTimeOffset.UtcNow;

            if (action == "lock")
            {
                if (id == actorUserId)
                {
                    return Error.Conflict(
                        "Conflict.SelfActionNotAllowed",
                        "Bạn không thể tự khóa tài khoản của chính mình.");
                }

                if (await IsLastActiveAdminAsync(user, ct))
                {
                    return Error.Conflict(
                        "Conflict.LastActiveAdmin",
                        "Không thể khóa quản trị viên đang hoạt động cuối cùng.");
                }

                var duration = request.Duration?.Trim().ToLowerInvariant();
                DateTimeOffset? lockoutEnd = duration switch
                {
                    "15m" => now.AddMinutes(15),
                    "1h" => now.AddHours(1),
                    "24h" => now.AddHours(24),
                    "permanent" => DateTimeOffset.MaxValue,
                    _ => null
                };

                if (lockoutEnd is null)
                {
                    return Error.Validation(
                        "Validation.InvalidLockoutDuration",
                        "Thời lượng khóa không hợp lệ.");
                }

                user.LockoutEnabled = true;
                user.LockoutEnd = lockoutEnd;
                user.SecurityStamp = Guid.NewGuid().ToString();
                shouldRevokeTokens = true;
            }
            else if (action == "unlock")
            {
                user.LockoutEnd = null;
                user.AccessFailedCount = 0;
            }
            else
            {
                return Error.Validation(
                    "Validation.InvalidLockoutAction",
                    "Hành động khóa không hợp lệ.");
            }

            user.UpdatedAt = DateTime.UtcNow;
            await _unitOfWork.SaveChangesAsync(ct);

            var customer = await _dbContext.Customers
                .AsNoTracking()
                .Where(c => c.UserId == id)
                .Select(c => new { c.Id, c.CustomerCode })
                .FirstOrDefaultAsync(ct);

            return MapDetailDto(user, customer?.Id, customer?.CustomerCode, now);
        }, cancellationToken);

        if (txResult.IsSuccess && shouldRevokeTokens && _refreshTokenService is not null)
        {
            await _refreshTokenService.RevokeRefreshTokenAsync(id, null, cancellationToken);
        }

        return txResult;
    }

    public async Task<Result<AdminUserDetailDto>> UpdateUserRoleAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserRoleRequest request,
        CancellationToken cancellationToken = default)
    {
        var canonicalRole = request.Role.Trim().ToLowerInvariant() switch
        {
            "admin" => "Admin",
            "staff" => "Staff",
            "customer" => "Customer",
            _ => null
        };

        if (canonicalRole is null)
        {
            return Error.Validation(
                "Validation.InvalidRole",
                "Vai trò không hợp lệ (chỉ chấp nhận 'Admin', 'Staff', hoặc 'Customer').");
        }

        var shouldRevokeTokens = false;

        var txResult = await _unitOfWork.ExecuteInTransactionAsync<Result<AdminUserDetailDto>>(async ct =>
        {
            var user = await _dbContext.Users
                .Include(u => u.UserRoles)
                .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.Id == id, ct);

            if (user is null)
            {
                return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
            }

            var isDemotingFromAdmin = HasRole(user, "Admin") &&
                                      !string.Equals(canonicalRole, "Admin", StringComparison.OrdinalIgnoreCase);

            if (isDemotingFromAdmin && id == actorUserId)
            {
                return Error.Conflict(
                    "Conflict.SelfActionNotAllowed",
                    "Bạn không thể tự hạ quyền quản trị viên của chính mình.");
            }

            if (isDemotingFromAdmin && await IsLastActiveAdminAsync(user, ct))
            {
                return Error.Conflict(
                    "Conflict.LastActiveAdmin",
                    "Không thể hạ quyền quản trị viên đang hoạt động cuối cùng.");
            }

            var normalizedTargetRole = canonicalRole.ToUpperInvariant();
            var targetRole = await _dbContext.Roles
                .FirstOrDefaultAsync(r => r.NormalizedName == normalizedTargetRole, ct);

            if (targetRole is null)
            {
                return Error.NotFound("AdminUser.RoleNotFound", "Không tìm thấy vai trò trong hệ thống.");
            }

            if (user.UserRoles.Count > 0)
            {
                _dbContext.UserRoles.RemoveRange(user.UserRoles);
            }

            var newUserRole = new UserRole
            {
                UserId = user.Id,
                RoleId = targetRole.Id,
                Role = targetRole
            };
            _dbContext.UserRoles.Add(newUserRole);

            user.SecurityStamp = Guid.NewGuid().ToString();
            user.UpdatedAt = DateTime.UtcNow;
            shouldRevokeTokens = true;

            await _unitOfWork.SaveChangesAsync(ct);

            var customer = await _dbContext.Customers
                .AsNoTracking()
                .Where(c => c.UserId == id)
                .Select(c => new { c.Id, c.CustomerCode })
                .FirstOrDefaultAsync(ct);

            var roles = new List<string> { targetRole.Name ?? canonicalRole };
            var now = DateTimeOffset.UtcNow;

            return new AdminUserDetailDto(
                user.Id,
                user.FullName,
                user.Email ?? string.Empty,
                user.PhoneNumber,
                canonicalRole,
                roles,
                user.IsActive,
                user.CreatedAt,
                user.UpdatedAt,
                customer?.Id,
                customer?.CustomerCode,
                IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now),
                user.LockoutEnd,
                user.AccessFailedCount);
        }, cancellationToken);

        if (txResult.IsSuccess && shouldRevokeTokens && _refreshTokenService is not null)
        {
            await _refreshTokenService.RevokeRefreshTokenAsync(id, null, cancellationToken);
        }

        return txResult;
    }

    public async Task<Result<AdminResetPasswordResponse>> ResetUserPasswordAsync(
        Guid id,
        Guid actorUserId,
        CancellationToken cancellationToken = default)
    {
        if (_userManager is null)
        {
            throw new InvalidOperationException("UserManager<User> is required for ResetUserPasswordAsync.");
        }

        if (id == actorUserId)
        {
            return Error.Conflict(
                "Conflict.SelfActionNotAllowed",
                "Bạn không thể tự đặt lại mật khẩu bằng chức năng quản trị. Vui lòng dùng tính năng đổi mật khẩu cá nhân.");
        }

        var txResult = await _unitOfWork.ExecuteInTransactionAsync<Result<AdminResetPasswordResponse>>(async ct =>
        {
            var user = await _userManager.FindByIdAsync(id.ToString());
            if (user is null)
            {
                return Error.NotFound("AdminUser.NotFound", "Không tìm thấy người dùng.");
            }

            var temporaryPassword = GenerateStrongPassword(14);
            var resetToken = await _userManager.GeneratePasswordResetTokenAsync(user);
            var resetResult = await _userManager.ResetPasswordAsync(user, resetToken, temporaryPassword);

            if (!resetResult.Succeeded)
            {
                return Error.Validation(
                    "AdminUser.ResetPasswordFailed",
                    string.Join("; ", resetResult.Errors.Select(e => e.Description)));
            }

            var now = DateTimeOffset.UtcNow;
            var wasLockedOut = IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now);

            user.LockoutEnd = null;
            user.AccessFailedCount = 0;
            user.SecurityStamp = Guid.NewGuid().ToString();
            user.UpdatedAt = DateTime.UtcNow;

            var updateResult = await _userManager.UpdateAsync(user);
            if (!updateResult.Succeeded)
            {
                return Error.Validation(
                    "AdminUser.ResetPasswordFailed",
                    string.Join("; ", updateResult.Errors.Select(e => e.Description)));
            }

            return new AdminResetPasswordResponse(temporaryPassword, wasLockedOut);
        }, cancellationToken);

        if (txResult.IsSuccess && _refreshTokenService is not null)
        {
            await _refreshTokenService.RevokeRefreshTokenAsync(id, null, cancellationToken);
        }

        return txResult;
    }

    private async Task<bool> IsLastActiveAdminAsync(User user, CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var isActiveAdmin = HasRole(user, "Admin") &&
                            user.IsActive &&
                            !IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now);

        if (!isActiveAdmin)
            return false;

        if (_dbContext.Database.IsRelational())
        {
            // Serialize concurrent last-active-admin mutations by locking the ADMIN role row.
            await _dbContext.Roles
                .FromSqlRaw("SELECT * FROM `Roles` WHERE `NormalizedName` = 'ADMIN' FOR UPDATE")
                .AsNoTracking()
                .FirstOrDefaultAsync(cancellationToken);
        }

        var otherActiveAdminsCount = await _dbContext.Users
            .AsNoTracking()
            .CountAsync(u =>
                u.Id != user.Id &&
                u.IsActive &&
                (!u.LockoutEnabled || u.LockoutEnd == null || u.LockoutEnd <= now) &&
                u.UserRoles.Any(ur => ur.Role.NormalizedName == "ADMIN"),
                cancellationToken);

        return otherActiveAdminsCount == 0;
    }

    private static bool HasRole(User user, string roleName)
        => user.UserRoles.Any(ur =>
            string.Equals(ur.Role.Name, roleName, StringComparison.OrdinalIgnoreCase));

    private static bool IsUserLockedOut(bool lockoutEnabled, DateTimeOffset? lockoutEnd, DateTimeOffset now)
        => lockoutEnabled && lockoutEnd.HasValue && lockoutEnd.Value > now;

    private static AdminUserDetailDto MapDetailDto(
        User user,
        int? customerId,
        string? customerCode,
        DateTimeOffset now)
    {
        var roles = user.UserRoles
            .Select(ur => ur.Role.Name)
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Select(name => name!)
            .ToList();
        var orderedRoles = OrderRoles(roles);

        return new AdminUserDetailDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.PhoneNumber,
            ResolvePrimaryRole(orderedRoles),
            orderedRoles,
            user.IsActive,
            user.CreatedAt,
            user.UpdatedAt,
            customerId,
            customerCode,
            IsUserLockedOut(user.LockoutEnabled, user.LockoutEnd, now),
            user.LockoutEnd,
            user.AccessFailedCount);
    }

    private static string GenerateStrongPassword(int length)
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
        const string lower = "abcdefghijkmnopqrstuvwxyz";
        const string digits = "23456789";
        const string special = "!@#$%^&*-_=+";
        const string all = upper + lower + digits + special;

        var chars = new char[length];
        chars[0] = upper[RandomNumberGenerator.GetInt32(upper.Length)];
        chars[1] = lower[RandomNumberGenerator.GetInt32(lower.Length)];
        chars[2] = digits[RandomNumberGenerator.GetInt32(digits.Length)];
        chars[3] = special[RandomNumberGenerator.GetInt32(special.Length)];

        for (var i = 4; i < length; i++)
        {
            chars[i] = all[RandomNumberGenerator.GetInt32(all.Length)];
        }

        // Fisher-Yates shuffle
        for (var i = length - 1; i > 0; i--)
        {
            var j = RandomNumberGenerator.GetInt32(i + 1);
            (chars[i], chars[j]) = (chars[j], chars[i]);
        }

        return new string(chars);
    }

    public static bool IsDuplicatePhoneException(DbUpdateException ex)
        => ex.InnerException is MySqlException { Number: 1062 } mysqlEx &&
           mysqlEx.Message.Contains("phone_number", StringComparison.OrdinalIgnoreCase);

    public static bool IsDuplicateEmailException(DbUpdateException ex)
        => ex.InnerException is MySqlException { Number: 1062 } mysqlEx &&
           (mysqlEx.Message.Contains("email", StringComparison.OrdinalIgnoreCase) ||
            mysqlEx.Message.Contains("user_name", StringComparison.OrdinalIgnoreCase));

    private static string ResolvePrimaryRole(IReadOnlyCollection<string> roles)
    {
        if (roles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase)))
            return "Admin";
        if (roles.Any(r => string.Equals(r, "Staff", StringComparison.OrdinalIgnoreCase)))
            return "Staff";
        if (roles.Any(r => string.Equals(r, "Customer", StringComparison.OrdinalIgnoreCase)))
            return "Customer";

        return roles.FirstOrDefault() ?? string.Empty;
    }

    private static List<string> OrderRoles(IEnumerable<string> roles)
    {
        return roles
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(GetRolePriority)
            .ThenBy(r => r, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static int GetRolePriority(string role) => role.ToLowerInvariant() switch
    {
        "admin" => 0,
        "staff" => 1,
        "customer" => 2,
        _ => 3
    };
}
