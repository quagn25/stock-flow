using MediatR;
using StockFlow.Application.Abstractions.Common;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Application.Features.Auth.Events;
using System.Security.Claims;

namespace StockFlow.Application.Features.Auth.Services;

public sealed class AuthService : IAuthService
{
    private readonly IIdentityService _identityService;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IRefreshTokenService _refreshTokenService;
    private readonly IEmailService _emailService;
    private readonly IMediator? _mediator;
    private readonly IGoogleAuthService? _googleAuthService;

    public AuthService(
        IIdentityService identityService,
        IJwtTokenService jwtTokenService,
        IRefreshTokenService refreshTokenService,
        IEmailService emailService,
        IMediator? mediator = null,
        IGoogleAuthService? googleAuthService = null)
    {
        _identityService = identityService;
        _jwtTokenService = jwtTokenService;
        _refreshTokenService = refreshTokenService;
        _emailService = emailService;
        _mediator = mediator;
        _googleAuthService = googleAuthService;
    }

    private string IssueAccessToken(IdentityUserDto user)
        => string.IsNullOrEmpty(user.SecurityStamp)
            ? _jwtTokenService.GenerateAccessToken(user.Id, user.Email, user.FullName, user.Roles)
            : _jwtTokenService.GenerateAccessToken(user.Id, user.Email, user.FullName, user.Roles, user.SecurityStamp);

    public async Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request)
    {
        var createResult = await _identityService.CreateUserAsync(
            request.Email,
            request.FullName,
            request.Password,
            defaultRole: "Customer",
            phoneNumber: request.PhoneNumber);

        if (createResult.IsFailure)
            return Result.Failure<AuthResponse>(createResult.Error);

        var user = createResult.Value;

        // Tự động tạo bản ghi Customer qua Domain Event
        if (_mediator != null)
        {
            await _mediator.Publish(new UserRegisteredEvent(
                user.Id,
                user.Email,
                user.FullName,
                request.PhoneNumber,
                "Customer"));
        }

        var accessToken = IssueAccessToken(user);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();
        var expiry = DateTime.UtcNow.AddDays(7);

        await _refreshTokenService.SaveRefreshTokenAsync(user.Id, refreshToken, expiry);

        return new AuthResponse(
            accessToken,
            refreshToken,
            DateTime.UtcNow.AddHours(1),
            user.Id,
            user.Email,
            user.FullName,
            user.Roles);
    }

    public async Task<Result<AuthResponse>> LoginAsync(LoginRequest request)
    {
        var validateResult = await _identityService.ValidateCredentialsAsync(request.Email, request.Password);
        if (validateResult.IsFailure)
            return Result.Failure<AuthResponse>(validateResult.Error);

        var user = validateResult.Value;
        var accessToken = IssueAccessToken(user);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();
        var expiry = request.RememberMe ? DateTime.UtcNow.AddDays(30) : DateTime.UtcNow.AddDays(7);

        await _refreshTokenService.SaveRefreshTokenAsync(user.Id, refreshToken, expiry);

        return new AuthResponse(
            accessToken,
            refreshToken,
            DateTime.UtcNow.AddHours(1),
            user.Id,
            user.Email,
            user.FullName,
            user.Roles);
    }

    public async Task<Result<AuthResponse>> RefreshTokenAsync(RefreshTokenRequest request)
    {
        Guid userId;
        string? stampClaim = null;

        if (!string.IsNullOrWhiteSpace(request.AccessToken))
        {
            var principal = _jwtTokenService.ValidateToken(request.AccessToken);
            if (principal == null)
                return Error.Unauthorized("Auth.InvalidToken", "Phiên đăng nhập không hợp lệ.");

            var userIdString = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (!Guid.TryParse(userIdString, out userId))
                return Error.Unauthorized("Auth.InvalidToken", "Lỗi xác thực người dùng.");

            stampClaim = principal.FindFirst("security_stamp")?.Value;
            if (string.IsNullOrEmpty(stampClaim))
                return Error.Unauthorized("Auth.InvalidToken", "Phiên đăng nhập thiếu security stamp.");
        }
        else
        {
            var lookedUpUserId = await _refreshTokenService.FindUserIdByRefreshTokenAsync(request.RefreshToken);
            if (lookedUpUserId == null)
                return Error.Unauthorized("Auth.InvalidRefreshToken", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");

            userId = lookedUpUserId.Value;
        }

        var userResult = await _identityService.GetUserByIdAsync(userId);
        if (userResult.IsFailure)
            return Error.Unauthorized("Auth.InvalidRefreshToken", "Phiên đăng nhập đã hết hạn hoặc tài khoản không khả dụng.");

        var user = userResult.Value;
        if (user.IsLockedOut)
            return Error.Unauthorized("Auth.LockedOut", "Tài khoản đã bị tạm khóa.");

        if (!string.IsNullOrEmpty(stampClaim) && !string.Equals(stampClaim, user.SecurityStamp, StringComparison.Ordinal))
            return Error.Unauthorized("Auth.InvalidToken", "Phiên đăng nhập đã bị thu hồi.");

        var newRefreshToken = _jwtTokenService.GenerateRefreshToken();
        var newExpiry = DateTime.UtcNow.AddDays(7);

        var rotateResult = await _refreshTokenService.ValidateAndRotateRefreshTokenAsync(
            user.Id,
            request.RefreshToken,
            newRefreshToken,
            newExpiry);

        if (rotateResult.Status == RefreshTokenStatus.ReusedCompromised)
        {
            return Error.Unauthorized("Auth.CompromisedToken", "Phát hiện phiên làm việc bất thường (Token reuse). Toàn bộ phiên đã bị thu hồi.");
        }

        if (rotateResult.Status != RefreshTokenStatus.Valid)
        {
            return Error.Unauthorized("Auth.InvalidRefreshToken", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
        }

        var newAccessToken = IssueAccessToken(user);

        return new AuthResponse(
            newAccessToken,
            newRefreshToken,
            DateTime.UtcNow.AddHours(1),
            user.Id,
            user.Email,
            user.FullName,
            user.Roles);
    }

    public async Task<Result> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        var tokenResult = await _identityService.GeneratePasswordResetTokenAsync(request.Email);
        if (tokenResult.IsSuccess)
        {
            await _emailService.SendPasswordResetEmailAsync(request.Email, tokenResult.Value);
        }

        // Always return success to prevent email enumeration
        return Result.Success();
    }

    public async Task<Result> ResetPasswordAsync(ResetPasswordRequest request)
    {
        var result = await _identityService.ResetPasswordAsync(request.Email, request.Token, request.NewPassword);
        if (result.IsSuccess)
        {
            // Thu hồi toàn bộ Refresh Token của user (kể cả tài khoản đang inactive) để vô hiệu hóa phiên cũ
            var userResult = await _identityService.GetUserByEmailIncludingInactiveAsync(request.Email);
            if (userResult.IsSuccess)
            {
                await _refreshTokenService.RevokeRefreshTokenAsync(userResult.Value.Id, null);
            }
        }
        return result;
    }

    public async Task<Result> ChangePasswordAsync(Guid userId, ChangePasswordRequest request)
    {
        var result = await _identityService.ChangePasswordAsync(userId, request.CurrentPassword, request.NewPassword);
        if (result.IsSuccess)
        {
            // Thu hồi toàn bộ Refresh Token của user để vô hiệu hóa phiên cũ
            await _refreshTokenService.RevokeRefreshTokenAsync(userId, null);
        }
        return result;
    }

    public async Task<Result> LogoutAsync(Guid userId, string? refreshToken = null)
    {
        await _refreshTokenService.RevokeRefreshTokenAsync(userId, refreshToken);
        return Result.Success();
    }

    public async Task<Result<AuthResponse>> GoogleLoginAsync(GoogleLoginRequest request, CancellationToken cancellationToken = default)
    {
        if (_googleAuthService == null)
        {
            return Error.Failure("Auth.GoogleServiceUnavailable", "Dịch vụ xác thực Google chưa được cấu hình.");
        }

        var verifyResult = await _googleAuthService.VerifyTokenAsync(request.IdToken, cancellationToken);
        if (verifyResult.IsFailure)
        {
            return Result.Failure<AuthResponse>(verifyResult.Error);
        }

        var googleUser = verifyResult.Value;

        var externalUserResult = await _identityService.GetOrCreateExternalUserAsync(
            "Google",
            googleUser.Subject,
            googleUser.Email,
            googleUser.Name);

        if (externalUserResult.IsFailure)
        {
            return Result.Failure<AuthResponse>(externalUserResult.Error);
        }

        var (user, isNewUser) = externalUserResult.Value;

        // Nếu là người dùng mới đăng ký qua Google, kích hoạt event tạo hồ sơ Customer
        if (isNewUser && _mediator != null)
        {
            await _mediator.Publish(
                new UserRegisteredEvent(user.Id, user.Email, user.FullName, null, "Customer"),
                cancellationToken);
        }

        var accessToken = IssueAccessToken(user);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();

        var refreshTokenExpiry = request.RememberMe ? DateTime.UtcNow.AddDays(30) : DateTime.UtcNow.AddDays(7);
        await _refreshTokenService.SaveRefreshTokenAsync(user.Id, refreshToken, refreshTokenExpiry, cancellationToken);

        var response = new AuthResponse(
            AccessToken: accessToken,
            RefreshToken: refreshToken,
            ExpiresAt: DateTime.UtcNow.AddHours(1),
            UserId: user.Id,
            Email: user.Email,
            FullName: user.FullName,
            Roles: user.Roles
        );

        return response;
    }
}
