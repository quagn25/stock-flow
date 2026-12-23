using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Auth.DTOs;
using System.Security.Claims;
using Microsoft.AspNetCore.RateLimiting;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IIdentityService _identityService;
    private readonly IWebHostEnvironment? _environment;

    public AuthController(
        IAuthService authService,
        IIdentityService identityService,
        IWebHostEnvironment? environment = null)
    {
        _authService = authService;
        _identityService = identityService;
        _environment = environment;
    }

    private static object ToPublicAuthResponse(AuthResponse auth) => new
    {
        auth.AccessToken,
        auth.ExpiresAt,
        auth.UserId,
        auth.Email,
        auth.FullName,
        auth.Roles
    };

    private void SetNoStoreHeaders()
    {
        Response.Headers.CacheControl = "no-store";
        Response.Headers.Pragma = "no-cache";
    }

    [HttpPost("register")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var result = await _authService.RegisterAsync(request);
        if (result.IsFailure) return BadRequest(result.Error);

        SetNoStoreHeaders();
        SetRefreshTokenCookie(result.Value.RefreshToken);
        return Ok(ToPublicAuthResponse(result.Value));
    }

    [HttpPost("login")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var result = await _authService.LoginAsync(request);
        if (result.IsFailure) return Unauthorized(result.Error);

        SetNoStoreHeaders();
        SetRefreshTokenCookie(result.Value.RefreshToken, request.RememberMe);
        return Ok(ToPublicAuthResponse(result.Value));
    }

    [HttpPost("google")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request)
    {
        var result = await _authService.GoogleLoginAsync(request);
        if (result.IsFailure) return Unauthorized(result.Error);

        SetNoStoreHeaders();
        SetRefreshTokenCookie(result.Value.RefreshToken, request.RememberMe);
        return Ok(ToPublicAuthResponse(result.Value));
    }

    [HttpPost("refresh-token")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequest? request = null)
    {
        var refreshToken = Request.Cookies["refreshToken"];
        if (string.IsNullOrWhiteSpace(refreshToken))
        {
            return Unauthorized(Error.Unauthorized("Auth.InvalidRefreshToken", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."));
        }

        var result = await _authService.RefreshTokenAsync(new RefreshTokenRequest(request?.AccessToken ?? string.Empty, refreshToken));
        if (result.IsFailure) return Unauthorized(result.Error);

        SetNoStoreHeaders();
        SetRefreshTokenCookie(result.Value.RefreshToken);
        return Ok(ToPublicAuthResponse(result.Value));
    }

    [HttpPost("forgot-password")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        var result = await _authService.ForgotPasswordAsync(request);
        if (result.IsFailure) return BadRequest(result.Error);
        return Ok(new { Message = "Nếu email hợp lệ, chúng tôi đã gửi thư hướng dẫn khôi phục mật khẩu." });
    }

    [HttpPost("reset-password")]
    [EnableRateLimiting("AuthRateLimit")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var result = await _authService.ResetPasswordAsync(request);
        if (result.IsFailure) return BadRequest(result.Error);
        return Ok(new { Message = "Mật khẩu của bạn đã được đặt lại thành công." });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdString, out var userId))
            return Unauthorized();

        var result = await _identityService.GetUserByIdAsync(userId);
        if (result.IsFailure)
            return NotFound(result.Error);

        var user = result.Value;
        return Ok(new
        {
            Id = user.Id,
            Email = user.Email,
            FullName = user.FullName,
            Roles = user.Roles,
            PhoneNumber = user.PhoneNumber
        });
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdString, out var userId))
            return Unauthorized();

        var result = await _authService.ChangePasswordAsync(userId, request);
        if (result.IsFailure) return BadRequest(result.Error);
        return Ok(new { Message = "Đổi mật khẩu thành công." });
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var refreshToken = Request.Cookies["refreshToken"];

        if (Guid.TryParse(userIdString, out var userId))
        {
            var result = await _authService.LogoutAsync(userId, refreshToken);
            if (result.IsFailure) return BadRequest(result.Error);
        }

        DeleteRefreshTokenCookie();
        return Ok(new { Message = "Đăng xuất thành công." });
    }

    private bool UseSecureCookie => Request.IsHttps || (_environment?.IsProduction() ?? false);

    private void SetRefreshTokenCookie(string refreshToken, bool rememberMe = false)
    {
        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = UseSecureCookie,
            SameSite = SameSiteMode.Lax,
            Expires = rememberMe ? DateTime.UtcNow.AddDays(30) : DateTime.UtcNow.AddDays(7),
            Path = "/"
        };
        Response.Cookies.Append("refreshToken", refreshToken, cookieOptions);
    }

    private void DeleteRefreshTokenCookie()
    {
        Response.Cookies.Delete("refreshToken", new CookieOptions
        {
            HttpOnly = true,
            Secure = UseSecureCookie,
            SameSite = SameSiteMode.Lax,
            Path = "/"
        });
    }
}
