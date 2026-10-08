using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Services;
using System.Security.Claims;

namespace StockFlow.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize(Roles = "Customer")]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _customerService;

    public CustomersController(ICustomerService customerService)
    {
        _customerService = customerService;
    }

    private Guid GetUserId()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
        {
            throw new UnauthorizedAccessException("User ID is missing or invalid in token.");
        }
        return userId;
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var result = await _customerService.GetMyProfileAsync(GetUserId());
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return Ok(result.Value);
    }

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMyProfile([FromBody] UpdateCustomerProfileRequest request)
    {
        var result = await _customerService.UpdateMyProfileAsync(GetUserId(), request);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return NoContent();
    }

    [HttpGet("me/addresses")]
    public async Task<IActionResult> GetMyAddresses()
    {
        var result = await _customerService.GetMyAddressesAsync(GetUserId());
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return Ok(result.Value);
    }

    [HttpPost("me/addresses")]
    public async Task<IActionResult> CreateAddress([FromBody] CreateCustomerAddressRequest request)
    {
        var result = await _customerService.CreateAddressAsync(GetUserId(), request);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return CreatedAtAction(nameof(GetMyAddresses), null, result.Value);
    }

    [HttpPut("me/addresses/{id}")]
    public async Task<IActionResult> UpdateAddress(int id, [FromBody] UpdateCustomerAddressRequest request)
    {
        var result = await _customerService.UpdateAddressAsync(GetUserId(), id, request);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return NoContent();
    }

    [HttpDelete("me/addresses/{id}")]
    public async Task<IActionResult> DeleteAddress(int id)
    {
        var result = await _customerService.DeleteAddressAsync(GetUserId(), id);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return NoContent();
    }

    [HttpPatch("me/addresses/{id}/default")]
    public async Task<IActionResult> SetDefaultAddress(int id)
    {
        var result = await _customerService.SetDefaultAddressAsync(GetUserId(), id);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return NoContent();
    }
}
