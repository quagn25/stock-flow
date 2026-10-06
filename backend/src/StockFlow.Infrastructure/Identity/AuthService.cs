using Microsoft.AspNetCore.Identity;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Infrastructure.Identity;
using System.Security.Claims;

namespace StockFlow.Infrastructure.Identity;

public sealed class AuthService : IAuthService
{
    private readonly UserManager<User> _userManager;
    private readonly IJwtTokenService _jwtTokenService;

    public AuthService(UserManager<User> userManager, IJwtTokenService jwtTokenService)
    {
        _userManager = userManager;
        _jwtTokenService = jwtTokenService;
    }

    public async Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request)
    {
        var existingUser = await _userManager.FindByEmailAsync(request.Email);
        if (existingUser != null)
            return Error.Conflict("Auth.EmailExists", "Email này đã được sử dụng.");

        var user = new User
        {
            Email = request.Email,
            UserName = request.Email,
            FullName = request.FullName
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            return Error.Validation("Auth.RegistrationFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(user, "Customer");

        var roles = await _userManager.GetRolesAsync(user);
        var accessToken = _jwtTokenService.GenerateAccessToken(user.Id, user.Email, user.FullName, roles);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();

        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        await _userManager.UpdateAsync(user);

        return new AuthResponse(accessToken, refreshToken, DateTime.UtcNow.AddHours(1), user.Id, user.Email, user.FullName, roles);
    }

    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null || !user.IsActive)
            return Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác.");

        // Kiểm tra xem tài khoản có đang bị khóa hay không
        if (await _userManager.IsLockedOutAsync(user))
            return Error.Conflict("Auth.LockedOut", "Tài khoản của bạn tạm thời bị khóa do nhập sai mật khẩu quá nhiều lần.");

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!isPasswordValid)
        {
            // Tăng biến đếm số lần nhập sai
            await _userManager.AccessFailedAsync(user);
            return Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác.");
        }

        // Nếu đăng nhập thành công, reset lại bộ đếm số lần nhập sai
        await _userManager.ResetAccessFailedCountAsync(user);

        var roles = await _userManager.GetRolesAsync(user);
        var accessToken = _jwtTokenService.GenerateAccessToken(user.Id, user.Email!, user.FullName, roles);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();

        user.RefreshToken = refreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        await _userManager.UpdateAsync(user);

        return new AuthResponse(accessToken, refreshToken, DateTime.UtcNow.AddHours(1), user.Id, user.Email!, user.FullName, roles);
    }

    public async Task<Result<AuthResponse>> RefreshTokenAsync(RefreshTokenRequest request)
    {
        var principal = _jwtTokenService.ValidateToken(request.AccessToken);
        if (principal == null)
            return Error.Unauthorized("Auth.InvalidToken", "Phiên đăng nhập không hợp lệ.");

        var userIdString = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdString, out var userId))
            return Error.Unauthorized("Auth.InvalidToken", "Lỗi xác thực người dùng.");

        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || user.RefreshToken != request.RefreshToken || user.RefreshTokenExpiryTime <= DateTime.UtcNow)
            return Error.Unauthorized("Auth.InvalidRefreshToken", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");

        var roles = await _userManager.GetRolesAsync(user);
        var newAccessToken = _jwtTokenService.GenerateAccessToken(user.Id, user.Email!, user.FullName, roles);
        var newRefreshToken = _jwtTokenService.GenerateRefreshToken();

        user.RefreshToken = newRefreshToken;
        user.RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(7);
        await _userManager.UpdateAsync(user);

        return new AuthResponse(newAccessToken, newRefreshToken, DateTime.UtcNow.AddHours(1), user.Id, user.Email!, user.FullName, roles);
    }

    public async Task<Result> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
            return Result.Success(); // Always return success to prevent email enumeration

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        
        // TODO: In production, send token via email (e.g., using IEmailService)
        // Console.WriteLine($"Reset Token for {user.Email}: {token}");
        
        return Result.Success();
    }

    public async Task<Result> ResetPasswordAsync(ResetPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản này.");

        var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!result.Succeeded)
            return Error.Validation("Auth.ResetFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        return Result.Success();
    }

    public async Task<Result> ChangePasswordAsync(Guid userId, ChangePasswordRequest request)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return Error.NotFound("Auth.UserNotFound", "Không tìm thấy tài khoản này.");

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
            return Error.Validation("Auth.ChangeFailed", string.Join("; ", result.Errors.Select(e => e.Description)));

        return Result.Success();
    }
}