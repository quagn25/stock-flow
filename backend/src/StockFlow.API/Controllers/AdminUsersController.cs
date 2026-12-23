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

    private IActionResult MapError(Error error)
    {
        if (error.Code.StartsWith("NotFound.", StringComparison.Ordinal))
            return NotFound(error);

        if (error.Code.StartsWith("Conflict.", StringComparison.Ordinal))
            return Conflict(error);

        return BadRequest(error);
    }
}
