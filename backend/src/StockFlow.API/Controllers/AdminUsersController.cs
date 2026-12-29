using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Admin.DTOs;
using StockFlow.Application.Features.Admin.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Policy = "AdminOnly")]
public sealed class AdminUsersController : ControllerBase
{
    private readonly IAdminUserService _adminUserService;
    private readonly ILogger<AdminUsersController> _logger;

    public AdminUsersController(
        IAdminUserService adminUserService,
        ILogger<AdminUsersController> logger)
    {
        _adminUserService = adminUserService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers(
        [FromQuery] AdminUserListQuery query,
        CancellationToken cancellationToken)
    {
        var result = await _adminUserService.GetUsersAsync(query, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        return Ok(result.Value);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetUserById(
        Guid id,
        CancellationToken cancellationToken)
    {
        var result = await _adminUserService.GetUserByIdAsync(id, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        return Ok(result.Value);
    }

    [HttpPatch("{id:guid}/profile")]
    [EnableRateLimiting("AdminSensitiveRateLimit")]
    public async Task<IActionResult> UpdateUserProfile(
        Guid id,
        [FromBody] UpdateAdminUserProfileRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _adminUserService.UpdateUserProfileAsync(id, request, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        var actorUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "unknown";
        _logger.LogInformation(
            "Admin audit: action=UpdateUserProfile actorUserId={ActorUserId} targetUserId={TargetUserId} hasCustomerProfile={HasCustomerProfile} phoneProvided={PhoneProvided} emailProvided={EmailProvided}",
            actorUserId,
            id,
            result.Value.CustomerId.HasValue,
            !string.IsNullOrWhiteSpace(request.PhoneNumber),
            !string.IsNullOrWhiteSpace(request.Email));

        return Ok(result.Value);
    }

    [HttpPatch("{id:guid}/status")]
    [EnableRateLimiting("AdminSensitiveRateLimit")]
    public async Task<IActionResult> UpdateUserStatus(
        Guid id,
        [FromBody] UpdateAdminUserStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetActorUserId(out var actorUserId))
            return Unauthorized(Error.Unauthorized("Auth.InvalidActor", "Không thể xác thực người thực hiện thao tác."));

        var result = await _adminUserService.UpdateUserStatusAsync(id, actorUserId, request, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        _logger.LogInformation(
            "Admin audit: action=UpdateUserStatus actorUserId={ActorUserId} targetUserId={TargetUserId} isActive={IsActive}",
            actorUserId,
            id,
            request.IsActive);

        return Ok(result.Value);
    }

    [HttpPatch("{id:guid}/lockout")]
    [EnableRateLimiting("AdminSensitiveRateLimit")]
    public async Task<IActionResult> UpdateUserLockout(
        Guid id,
        [FromBody] UpdateAdminUserLockoutRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetActorUserId(out var actorUserId))
            return Unauthorized(Error.Unauthorized("Auth.InvalidActor", "Không thể xác thực người thực hiện thao tác."));

        var result = await _adminUserService.UpdateUserLockoutAsync(id, actorUserId, request, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        _logger.LogInformation(
            "Admin audit: action=UpdateUserLockout actorUserId={ActorUserId} targetUserId={TargetUserId} lockoutAction={LockoutAction} duration={Duration}",
            actorUserId,
            id,
            request.Action,
            request.Duration ?? "none");

        return Ok(result.Value);
    }

    [HttpPut("{id:guid}/role")]
    [EnableRateLimiting("AdminSensitiveRateLimit")]
    public async Task<IActionResult> UpdateUserRole(
        Guid id,
        [FromBody] UpdateAdminUserRoleRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetActorUserId(out var actorUserId))
            return Unauthorized(Error.Unauthorized("Auth.InvalidActor", "Không thể xác thực người thực hiện thao tác."));

        var result = await _adminUserService.UpdateUserRoleAsync(id, actorUserId, request, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        _logger.LogInformation(
            "Admin audit: action=UpdateUserRole actorUserId={ActorUserId} targetUserId={TargetUserId} newRole={NewRole}",
            actorUserId,
            id,
            result.Value.Role);

        return Ok(result.Value);
    }

    [HttpPost("{id:guid}/reset-password")]
    [EnableRateLimiting("AdminSensitiveRateLimit")]
    public async Task<IActionResult> ResetUserPassword(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!TryGetActorUserId(out var actorUserId))
            return Unauthorized(Error.Unauthorized("Auth.InvalidActor", "Không thể xác thực người thực hiện thao tác."));

        var result = await _adminUserService.ResetUserPasswordAsync(id, actorUserId, cancellationToken);
        if (result.IsFailure)
            return MapError(result.Error);

        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";

        _logger.LogInformation(
            "Admin audit: action=ResetUserPassword actorUserId={ActorUserId} targetUserId={TargetUserId} unlocked={Unlocked}",
            actorUserId,
            id,
            result.Value.Unlocked);

        return Ok(result.Value);
    }

    private bool TryGetActorUserId(out Guid actorUserId)
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out actorUserId) && actorUserId != Guid.Empty;
    }

    private IActionResult MapError(Error error)
    {
        if (error.Code.StartsWith("NotFound.", StringComparison.Ordinal))
            return NotFound(error);

        if (error.Code.StartsWith("Conflict.", StringComparison.Ordinal))
            return Conflict(error);

        return BadRequest(error);
    }
}
