using System.Security.Claims;
using MediatR;
using Moq;
using StockFlow.Application.Abstractions.Common;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Application.Features.Auth.Events;
using StockFlow.Application.Features.Auth.Services;

namespace StockFlow.UnitTests.Infrastructure.Identity;

public class AuthServiceTests
{
    private readonly Mock<IIdentityService> _identityServiceMock;
    private readonly Mock<IJwtTokenService> _jwtTokenServiceMock;
    private readonly Mock<IRefreshTokenService> _refreshTokenServiceMock;
    private readonly Mock<IEmailService> _emailServiceMock;
    private readonly Mock<IMediator> _mediatorMock;
    private readonly Mock<IGoogleAuthService> _googleAuthServiceMock;
    private readonly AuthService _authService;

    public AuthServiceTests()
    {
        _identityServiceMock = new Mock<IIdentityService>();
        _jwtTokenServiceMock = new Mock<IJwtTokenService>();
        _refreshTokenServiceMock = new Mock<IRefreshTokenService>();
        _emailServiceMock = new Mock<IEmailService>();
        _mediatorMock = new Mock<IMediator>();
        _googleAuthServiceMock = new Mock<IGoogleAuthService>();

        _authService = new AuthService(
            _identityServiceMock.Object,
            _jwtTokenServiceMock.Object,
            _refreshTokenServiceMock.Object,
            _emailServiceMock.Object,
            _mediatorMock.Object,
            _googleAuthServiceMock.Object);
    }

    #region 1. POST /api/Auth/register

    [Fact]
    public async Task TC_REG_01_Register_ShouldReturnSuccess_WhenDataIsValid()
    {
        // Arrange
        var request = new RegisterRequest("Nguyễn Văn A", "newuser@test.com", "Pass@12345", "Pass@12345");
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, request.Email, request.FullName, true, false, ["Customer"]);

        _identityServiceMock.Setup(x => x.CreateUserAsync(request.Email, request.FullName, request.Password, "Customer"))
            .ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, request.Email, request.FullName, It.IsAny<IList<string>>()))
            .Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken())
            .Returns("mock-refresh-token");

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("mock-access-token", result.Value.AccessToken);
        _refreshTokenServiceMock.Verify(x => x.SaveRefreshTokenAsync(userId, "mock-refresh-token", It.IsAny<DateTime>(), default), Times.Once);
        _mediatorMock.Verify(x => x.Publish(It.Is<UserRegisteredEvent>(e => e.UserId == userId && e.Email == request.Email && e.Role == "Customer"), default), Times.Once);
    }

    [Fact]
    public async Task TC_REG_02_Register_ShouldReturnConflict_WhenEmailExists()
    {
        // Arrange
        var request = new RegisterRequest("Test User", "newuser@test.com", "Pass@12345", "Pass@12345");
        _identityServiceMock.Setup(x => x.CreateUserAsync(request.Email, request.FullName, request.Password, "Customer"))
            .ReturnsAsync(Error.Conflict("Auth.EmailExists", "Email này đã được sử dụng."));

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Auth.EmailExists", result.Error.Code);
    }

    [Fact]
    public async Task TC_REG_03_Register_ShouldReturnBadRequest_WhenPasswordIsTooWeak()
    {
        // Arrange
        var request = new RegisterRequest("Test User", "newuser@test.com", "123", "123");
        _identityServiceMock.Setup(x => x.CreateUserAsync(request.Email, request.FullName, request.Password, "Customer"))
            .ReturnsAsync(Error.Validation("Auth.RegistrationFailed", "Passwords must be at least 6 characters"));

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Auth.RegistrationFailed", result.Error.Code);
    }

    #endregion

    #region 2. POST /api/Auth/login

    [Fact]
    public async Task TC_LOG_01_Login_ShouldReturnSuccess_WhenCredentialsAreValid()
    {
        // Arrange
        var request = new LoginRequest("newuser@test.com", "Pass@12345");
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, request.Email, "Test", true, false, ["Customer"]);

        _identityServiceMock.Setup(x => x.ValidateCredentialsAsync(request.Email, request.Password))
            .ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, request.Email, "Test", It.IsAny<IList<string>>()))
            .Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken())
            .Returns("mock-refresh-token");

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("mock-access-token", result.Value.AccessToken);
        _refreshTokenServiceMock.Verify(x => x.SaveRefreshTokenAsync(userId, "mock-refresh-token", It.IsAny<DateTime>(), default), Times.Once);
    }

    [Fact]
    public async Task TC_LOG_02_Login_ShouldReturnUnauthorized_WhenPasswordIsWrong()
    {
        // Arrange
        var request = new LoginRequest("newuser@test.com", "WrongPass123!");
        _identityServiceMock.Setup(x => x.ValidateCredentialsAsync(request.Email, request.Password))
            .ReturnsAsync(Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác."));

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Auth.InvalidCredentials", result.Error.Code);
    }

    [Fact]
    public async Task TC_LOG_03_Login_ShouldReturnUnauthorized_WhenEmailDoesNotExist()
    {
        // Arrange
        var request = new LoginRequest("notexist@test.com", "Pass@12345");
        _identityServiceMock.Setup(x => x.ValidateCredentialsAsync(request.Email, request.Password))
            .ReturnsAsync(Error.NotFound("Auth.InvalidCredentials", "Tài khoản hoặc mật khẩu không chính xác."));

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Auth.InvalidCredentials", result.Error.Code);
    }

    [Fact]
    public async Task TC_LOG_04_Login_ShouldReturnConflict_WhenAccountIsLockedOut()
    {
        // Arrange
        var request = new LoginRequest("locked@test.com", "Pass@12345");
        _identityServiceMock.Setup(x => x.ValidateCredentialsAsync(request.Email, request.Password))
            .ReturnsAsync(Error.Conflict("Auth.LockedOut", "Tài khoản của bạn tạm thời bị khóa do nhập sai mật khẩu quá nhiều lần."));

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Auth.LockedOut", result.Error.Code);
    }

    [Fact]
    public async Task TC_LOG_05_Login_ShouldUseThirtyDaysExpiry_WhenRememberMeIsTrue()
    {
        // Arrange
        var request = new LoginRequest("newuser@test.com", "Pass@12345", RememberMe: true);
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, request.Email, "Test", true, false, ["Customer"]);

        _identityServiceMock.Setup(x => x.ValidateCredentialsAsync(request.Email, request.Password))
            .ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, request.Email, "Test", It.IsAny<IList<string>>()))
            .Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken())
            .Returns("mock-refresh-token");

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        // Refresh token expiry should be ~30 days in the future (> 25 days)
        _refreshTokenServiceMock.Verify(x => x.SaveRefreshTokenAsync(
            userId,
            "mock-refresh-token",
            It.Is<DateTime>(d => d > DateTime.UtcNow.AddDays(25)),
            default), Times.Once);
    }

    #endregion

    #region 3. POST /api/Auth/refresh-token

    [Fact]
    public async Task TC_REF_01_RefreshToken_ShouldReturnSuccess_WhenTokensAreValid()
    {
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "valid-refresh");
        var userId = Guid.NewGuid();
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new("security_stamp", "stamp-1")
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var userDto = new IdentityUserDto(userId, "test@test.com", "Test", true, false, [], SecurityStamp: "stamp-1");
        _identityServiceMock.Setup(x => x.GetUserByIdAsync(userId)).ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("new-refresh");
        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, userDto.Email, userDto.FullName, userDto.Roles, "stamp-1"))
            .Returns("new-access");

        _refreshTokenServiceMock.Setup(x => x.ValidateAndRotateRefreshTokenAsync(userId, request.RefreshToken, "new-refresh", It.IsAny<DateTime>(), default))
            .ReturnsAsync(new RefreshTokenValidationResult(RefreshTokenStatus.Valid));

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("new-access", result.Value.AccessToken);
    }

    [Fact]
    public async Task TC_REF_02_RefreshToken_ShouldReturnUnauthorized_WhenRefreshTokenIsInvalid()
    {
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "invalid-refresh");
        var userId = Guid.NewGuid();
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new("security_stamp", "stamp-1")
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var userDto = new IdentityUserDto(userId, "test@test.com", "Test", true, false, [], SecurityStamp: "stamp-1");
        _identityServiceMock.Setup(x => x.GetUserByIdAsync(userId)).ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("new-refresh");

        _refreshTokenServiceMock.Setup(x => x.ValidateAndRotateRefreshTokenAsync(userId, request.RefreshToken, "new-refresh", It.IsAny<DateTime>(), default))
            .ReturnsAsync(new RefreshTokenValidationResult(RefreshTokenStatus.Invalid));

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidRefreshToken", result.Error.Code);
    }

    [Fact]
    public async Task TC_REF_03_RefreshToken_ShouldReturnUnauthorized_WhenRefreshTokenIsExpired()
    {
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "expired-refresh");
        var userId = Guid.NewGuid();
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new("security_stamp", "stamp-1")
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var userDto = new IdentityUserDto(userId, "test@test.com", "Test", true, false, [], SecurityStamp: "stamp-1");
        _identityServiceMock.Setup(x => x.GetUserByIdAsync(userId)).ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("new-refresh");

        _refreshTokenServiceMock.Setup(x => x.ValidateAndRotateRefreshTokenAsync(userId, request.RefreshToken, "new-refresh", It.IsAny<DateTime>(), default))
            .ReturnsAsync(new RefreshTokenValidationResult(RefreshTokenStatus.Expired));

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidRefreshToken", result.Error.Code);
    }

    [Fact]
    public async Task TC_REF_04_RefreshToken_ShouldReturnUnauthorized_WhenAccessTokenIsInvalid()
    {
        // Arrange
        var request = new RefreshTokenRequest("invalid-jwt", "refresh-token");
        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns((ClaimsPrincipal?)null);

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidToken", result.Error.Code);
    }

    [Fact]
    public async Task TC_REF_05_RefreshToken_ShouldDetectReuseAndReturnCompromised()
    {
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "reused-refresh");
        var userId = Guid.NewGuid();
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new("security_stamp", "stamp-1")
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var userDto = new IdentityUserDto(userId, "test@test.com", "Test", true, false, [], SecurityStamp: "stamp-1");
        _identityServiceMock.Setup(x => x.GetUserByIdAsync(userId)).ReturnsAsync(userDto);

        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("new-refresh");

        _refreshTokenServiceMock.Setup(x => x.ValidateAndRotateRefreshTokenAsync(userId, request.RefreshToken, "new-refresh", It.IsAny<DateTime>(), default))
            .ReturnsAsync(new RefreshTokenValidationResult(RefreshTokenStatus.ReusedCompromised));

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.CompromisedToken", result.Error.Code);
    }

    #endregion

    #region 4. POST /api/Auth/forgot-password

    [Fact]
    public async Task TC_FGP_01_ForgotPassword_ShouldReturnSuccess_AndSendEmail_WhenEmailExists()
    {
        // Arrange
        var request = new ForgotPasswordRequest("newuser@test.com");
        _identityServiceMock.Setup(x => x.GeneratePasswordResetTokenAsync(request.Email))
            .ReturnsAsync("reset-token-123");

        // Act
        var result = await _authService.ForgotPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        _emailServiceMock.Verify(x => x.SendPasswordResetEmailAsync(request.Email, "reset-token-123", default), Times.Once);
    }

    [Fact]
    public async Task TC_FGP_02_ForgotPassword_ShouldReturnSuccess_WithoutSendingEmail_WhenEmailDoesNotExist()
    {
        // Arrange
        var request = new ForgotPasswordRequest("khongtontai@test.com");
        _identityServiceMock.Setup(x => x.GeneratePasswordResetTokenAsync(request.Email))
            .ReturnsAsync(Error.NotFound("Auth.UserNotFound", "Không tìm thấy"));

        // Act
        var result = await _authService.ForgotPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        _emailServiceMock.Verify(x => x.SendPasswordResetEmailAsync(It.IsAny<string>(), It.IsAny<string>(), default), Times.Never);
    }

    #endregion

    #region 5. POST /api/Auth/reset-password

    [Fact]
    public async Task TC_RSP_01_ResetPassword_ShouldReturnSuccess()
    {
        // Arrange
        var request = new ResetPasswordRequest("test@test.com", "valid-token", "NewPass@12345", "NewPass@12345");
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, request.Email, "Test User", true, false, ["Customer"]);

        _identityServiceMock.Setup(x => x.ResetPasswordAsync(request.Email, request.Token, request.NewPassword))
            .ReturnsAsync(Result.Success());
        _identityServiceMock.Setup(x => x.GetUserByEmailIncludingInactiveAsync(request.Email))
            .ReturnsAsync(Result.Success(userDto));

        // Act
        var result = await _authService.ResetPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        _refreshTokenServiceMock.Verify(x => x.RevokeRefreshTokenAsync(userId, null, default), Times.Once);
    }

    [Fact]
    public async Task TC_RSP_02_ResetPassword_ShouldReturnBadRequest_WhenTokenIsInvalid()
    {
        // Arrange
        var request = new ResetPasswordRequest("test@test.com", "fake-token", "NewPass@12345", "NewPass@12345");
        _identityServiceMock.Setup(x => x.ResetPasswordAsync(request.Email, request.Token, request.NewPassword))
            .ReturnsAsync(Error.Validation("Auth.ResetFailed", "Invalid token"));

        // Act
        var result = await _authService.ResetPasswordAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Auth.ResetFailed", result.Error.Code);
    }

    #endregion

    #region 6. POST /api/Auth/change-password

    [Fact]
    public async Task TC_CPW_01_ChangePassword_ShouldReturnSuccess()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var request = new ChangePasswordRequest("Pass@12345", "NewPass@12345", "NewPass@12345");
        _identityServiceMock.Setup(x => x.ChangePasswordAsync(userId, request.CurrentPassword, request.NewPassword))
            .ReturnsAsync(Result.Success());

        // Act
        var result = await _authService.ChangePasswordAsync(userId, request);

        // Assert
        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task TC_CPW_04_ChangePassword_ShouldReturnBadRequest_WhenCurrentPasswordIsWrong()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var request = new ChangePasswordRequest("Wrong@999", "NewPass@12345", "NewPass@12345");
        _identityServiceMock.Setup(x => x.ChangePasswordAsync(userId, request.CurrentPassword, request.NewPassword))
            .ReturnsAsync(Error.Validation("Auth.ChangeFailed", "Incorrect password"));

        // Act
        var result = await _authService.ChangePasswordAsync(userId, request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Auth.ChangeFailed", result.Error.Code);
    }

    #endregion

    #region 7. POST /api/Auth/logout

    [Fact]
    public async Task TC_LOGOUT_01_Logout_ShouldRevokeRefreshToken()
    {
        // Arrange
        var userId = Guid.NewGuid();
        _refreshTokenServiceMock.Setup(x => x.RevokeRefreshTokenAsync(userId, "active-refresh-token", default));

        // Act
        var result = await _authService.LogoutAsync(userId, "active-refresh-token");

        // Assert
        Assert.True(result.IsSuccess);
        _refreshTokenServiceMock.Verify(x => x.RevokeRefreshTokenAsync(userId, "active-refresh-token", default), Times.Once);
    }

    #endregion

    #region 8. POST /api/Auth/google

    [Fact]
    public async Task TC_GGL_01_GoogleLogin_ShouldReturnSuccessAndPublishEvent_WhenUserIsNew()
    {
        // Arrange
        var request = new GoogleLoginRequest("valid-google-id-token", RememberMe: false);
        var googleUserInfo = new GoogleUserInfo("newgoogle@example.com", "Google User", null, "google-sub-12345");
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, googleUserInfo.Email, googleUserInfo.Name, true, false, ["Customer"]);

        _googleAuthServiceMock.Setup(x => x.VerifyTokenAsync(request.IdToken, default))
            .ReturnsAsync(Result.Success(googleUserInfo));

        _identityServiceMock.Setup(x => x.GetOrCreateExternalUserAsync(
                "Google",
                googleUserInfo.Subject,
                googleUserInfo.Email,
                googleUserInfo.Name))
            .ReturnsAsync(Result.Success((userDto, true)));

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, googleUserInfo.Email, googleUserInfo.Name, userDto.Roles))
            .Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken())
            .Returns("mock-refresh-token");

        // Act
        var result = await _authService.GoogleLoginAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("mock-access-token", result.Value.AccessToken);
        _mediatorMock.Verify(x => x.Publish(It.Is<UserRegisteredEvent>(e =>
            e.UserId == userId && e.Email == googleUserInfo.Email && e.FullName == googleUserInfo.Name && e.Role == "Customer"),
            default), Times.Once);
        _refreshTokenServiceMock.Verify(x => x.SaveRefreshTokenAsync(userId, "mock-refresh-token", It.IsAny<DateTime>(), default), Times.Once);
    }

    [Fact]
    public async Task TC_GGL_02_GoogleLogin_ShouldReturnSuccessWithoutEvent_WhenUserAlreadyExists()
    {
        // Arrange
        var request = new GoogleLoginRequest("valid-google-id-token", RememberMe: true);
        var googleUserInfo = new GoogleUserInfo("existing@example.com", "Existing User", null, "google-sub-54321");
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, googleUserInfo.Email, googleUserInfo.Name, true, false, ["Customer"]);

        _googleAuthServiceMock.Setup(x => x.VerifyTokenAsync(request.IdToken, default))
            .ReturnsAsync(Result.Success(googleUserInfo));

        _identityServiceMock.Setup(x => x.GetOrCreateExternalUserAsync(
                "Google",
                googleUserInfo.Subject,
                googleUserInfo.Email,
                googleUserInfo.Name))
            .ReturnsAsync(Result.Success((userDto, false)));

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(userId, googleUserInfo.Email, googleUserInfo.Name, userDto.Roles))
            .Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken())
            .Returns("mock-refresh-token");

        // Act
        var result = await _authService.GoogleLoginAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        // Do not publish UserRegisteredEvent for existing user
        _mediatorMock.Verify(x => x.Publish(It.IsAny<UserRegisteredEvent>(), default), Times.Never);
        // RememberMe is true -> expiry > 25 days
        _refreshTokenServiceMock.Verify(x => x.SaveRefreshTokenAsync(userId, "mock-refresh-token", It.Is<DateTime>(d => d > DateTime.UtcNow.AddDays(25)), default), Times.Once);
    }

    [Fact]
    public async Task TC_GGL_03_GoogleLogin_ShouldReturnUnauthorized_WhenTokenIsInvalid()
    {
        // Arrange
        var request = new GoogleLoginRequest("invalid-id-token");
        _googleAuthServiceMock.Setup(x => x.VerifyTokenAsync(request.IdToken, default))
            .ReturnsAsync(Error.Unauthorized("Auth.InvalidGoogleToken", "Token Google không hợp lệ hoặc đã hết hạn."));

        // Act
        var result = await _authService.GoogleLoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidGoogleToken", result.Error.Code);
    }

    #endregion
}
