using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Features.Admin.DTOs;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/admin/staff")]
[Authorize(Roles = "Admin")]
public class AdminStaffController : ControllerBase
{
    private const string StaffRole = "Staff";
    private readonly IIdentityService _identityService;

    public AdminStaffController(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    [HttpGet]
    public async Task<IActionResult> GetStaffAccounts()
    {
        var users = await _identityService.GetUsersInRoleAsync(StaffRole);
        var result = users
            .Select(u => new StaffAccountDto(
                u.Id,
                u.FullName,
                u.Email,
                u.PhoneNumber,
                u.IsActive,
                u.IsLockedOut,
                u.Roles))
            .ToList();

        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateStaffAccount([FromBody] CreateStaffRequest request)
    {
        var result = await _identityService.CreateUserAsync(
            request.Email.Trim(),
            request.FullName.Trim(),
            request.Password,
            defaultRole: StaffRole,
            phoneNumber: string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim());

        if (result.IsFailure)
        {
            if (result.Error.Code.StartsWith("Conflict."))
                return Conflict(result.Error);

            return BadRequest(result.Error);
        }

        var user = result.Value;
        var dto = new StaffAccountDto(
            user.Id,
            user.FullName,
            user.Email,
            user.PhoneNumber,
            user.IsActive,
            user.IsLockedOut,
            user.Roles);

        return StatusCode(StatusCodes.Status201Created, dto);
    }
}
