using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Admin.DTOs;

namespace StockFlow.Application.Features.Admin.Services;

public interface IAdminUserService
{
    Task<Result<PagedList<AdminUserListItemDto>>> GetUsersAsync(
        AdminUserListQuery query,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> GetUserByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> UpdateUserProfileAsync(
        Guid id,
        UpdateAdminUserProfileRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> UpdateUserStatusAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserStatusRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> UpdateUserLockoutAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserLockoutRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AdminUserDetailDto>> UpdateUserRoleAsync(
        Guid id,
        Guid actorUserId,
        UpdateAdminUserRoleRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AdminResetPasswordResponse>> ResetUserPasswordAsync(
        Guid id,
        Guid actorUserId,
        CancellationToken cancellationToken = default);
}
