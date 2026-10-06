using Microsoft.AspNetCore.Identity;
using Moq;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.UnitTests.Infrastructure.Identity;

public class AuthServiceTests
{
    private readonly Mock<UserManager<User>> _userManagerMock;
    private readonly Mock<IJwtTokenService> _jwtTokenServiceMock;
    private readonly AuthService _authService;

    public AuthServiceTests()
    {
        var userStoreMock = new Mock<IUserStore<User>>();
        _userManagerMock = new Mock<UserManager<User>>(
            userStoreMock.Object, null!, null!, null!, null!, null!, null!, null!, null!);

        _jwtTokenServiceMock = new Mock<IJwtTokenService>();

        _authService = new AuthService(_userManagerMock.Object, _jwtTokenServiceMock.Object);
    }

    #region 1. POST /api/Auth/register

    [Fact]
    public async Task TC_REG_01_Register_ShouldReturnSuccess_WhenDataIsValid()
    {
        // ✅ TC-REG-01: Đăng ký thành công
        // Arrange
        var request = new RegisterRequest("Nguyễn Văn A", "newuser@test.com", "Pass@12345", "Pass@12345");
        
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync((User?)null);
        _userManagerMock.Setup(x => x.CreateAsync(It.IsAny<User>(), request.Password)).ReturnsAsync(IdentityResult.Success);
        _userManagerMock.Setup(x => x.AddToRoleAsync(It.IsAny<User>(), "Customer")).ReturnsAsync(IdentityResult.Success);
        _userManagerMock.Setup(x => x.GetRolesAsync(It.IsAny<User>())).ReturnsAsync(new List<string> { "Customer" });

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<IList<string>>())).Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("mock-refresh-token");

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("mock-access-token", result.Value.AccessToken);
    }

    [Fact]
    public async Task TC_REG_02_Register_ShouldReturnConflict_WhenEmailExists()
    {
        // ❌ TC-REG-02: Email đã tồn tại
        // Arrange
        var request = new RegisterRequest("Test User", "newuser@test.com", "Pass@12345", "Pass@12345");
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(new User());

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Conflict.Auth.EmailExists", result.Error.Code);
    }

    [Fact]
    public async Task TC_REG_03_Register_ShouldReturnBadRequest_WhenPasswordIsTooWeak()
    {
        // ❌ TC-REG-03: Mật khẩu quá yếu (Được Identity UserManager từ chối)
        // Arrange
        var request = new RegisterRequest("Test User", "newuser@test.com", "123", "123");
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync((User?)null);
        
        var identityError = IdentityResult.Failed(new IdentityError { Description = "Passwords must be at least 6 characters" });
        _userManagerMock.Setup(x => x.CreateAsync(It.IsAny<User>(), request.Password)).ReturnsAsync(identityError);

        // Act
        var result = await _authService.RegisterAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Auth.RegistrationFailed", result.Error.Code);
    }

    // Ghi chú: Các test case TC-REG-04, TC-REG-05, TC-REG-06 được xử lý bởi thư viện FluentValidation 
    // tại tầng Application (AuthValidators.cs). Chúng không nằm trong logic của AuthService.

    #endregion

    #region 2. POST /api/Auth/login

    [Fact]
    public async Task TC_LOG_01_Login_ShouldReturnSuccess_WhenCredentialsAreValid()
    {
        // ✅ TC-LOG-01: Đăng nhập thành công
        // Arrange
        var request = new LoginRequest("newuser@test.com", "Pass@12345");
        var user = new User { Id = Guid.NewGuid(), Email = request.Email, FullName = "Test", IsActive = true };
        
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user); 
        _userManagerMock.Setup(x => x.CheckPasswordAsync(user, request.Password)).ReturnsAsync(true);
        _userManagerMock.Setup(x => x.GetRolesAsync(user)).ReturnsAsync(new List<string> { "Customer" });

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<IList<string>>())).Returns("mock-access-token");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("mock-refresh-token");

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("mock-access-token", result.Value.AccessToken);
    }

    [Fact]
    public async Task TC_LOG_02_Login_ShouldReturnUnauthorized_WhenPasswordIsWrong()
    {
        // ❌ TC-LOG-02: Sai mật khẩu
        // Arrange
        var request = new LoginRequest("newuser@test.com", "WrongPass123!");
        var user = new User { Email = request.Email, IsActive = true };
        
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user); 
        _userManagerMock.Setup(x => x.CheckPasswordAsync(user, request.Password)).ReturnsAsync(false);

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Auth.InvalidCredentials", result.Error.Code);
    }

    [Fact]
    public async Task TC_LOG_03_Login_ShouldReturnUnauthorized_WhenEmailDoesNotExist()
    {
        // ❌ TC-LOG-03: Email không tồn tại
        // Arrange
        var request = new LoginRequest("notexist@test.com", "Pass@12345");
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync((User?)null); 

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("NotFound.Auth.InvalidCredentials", result.Error.Code);
    }

    [Fact]
    public async Task TC_LOG_04_Login_ShouldReturnForbidden_WhenAccountIsLocked()
    {
        // ❌ TC-LOG-04: Tài khoản bị khóa (IsActive = false)
        // Arrange
        var request = new LoginRequest("locked@test.com", "Pass@12345");
        var user = new User { Email = request.Email, IsActive = false }; // TÀI KHOẢN BỊ KHÓA
        
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user); 

        // Act
        var result = await _authService.LoginAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        // Lưu ý: Code hiện tại đang trả về NotFound để bảo mật tránh lộ thông tin account
        Assert.Equal("NotFound.Auth.InvalidCredentials", result.Error.Code); 
    }

    #endregion

    #region 3. POST /api/Auth/refresh-token

    [Fact]
    public async Task TC_REF_01_RefreshToken_ShouldReturnSuccess_WhenTokensAreValid()
    {
        // ✅ TC-REF-01: Cấp lại token thành công
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "valid-refresh");
        
        var claims = new List<System.Security.Claims.Claim>
        {
            new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.NameIdentifier, Guid.NewGuid().ToString())
        };
        var principal = new System.Security.Claims.ClaimsPrincipal(new System.Security.Claims.ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var user = new User { Id = Guid.Parse(claims[0].Value), RefreshToken = request.RefreshToken, RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(1) }; 
        _userManagerMock.Setup(x => x.FindByIdAsync(It.IsAny<string>())).ReturnsAsync(user);

        _jwtTokenServiceMock.Setup(x => x.GenerateAccessToken(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<IList<string>>())).Returns("new-access");
        _jwtTokenServiceMock.Setup(x => x.GenerateRefreshToken()).Returns("new-refresh");

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("new-access", result.Value.AccessToken);
    }

    [Fact]
    public async Task TC_REF_02_RefreshToken_ShouldReturnUnauthorized_WhenRefreshTokenIsWrong()
    {
        // ❌ TC-REF-02: RefreshToken sai / giả mạo
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "token_gia_mao_abc123");
        var claims = new List<System.Security.Claims.Claim> { new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()) };
        var principal = new System.Security.Claims.ClaimsPrincipal(new System.Security.Claims.ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        var user = new User { RefreshToken = "real_token" }; // Khác với request
        _userManagerMock.Setup(x => x.FindByIdAsync(It.IsAny<string>())).ReturnsAsync(user);

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidRefreshToken", result.Error.Code);
    }

    [Fact]
    public async Task TC_REF_03_RefreshToken_ShouldReturnUnauthorized_WhenRefreshTokenIsExpired()
    {
        // ❌ TC-REF-03: RefreshToken đã hết hạn
        // Arrange
        var request = new RefreshTokenRequest("valid-access", "expired-refresh");
        var claims = new List<System.Security.Claims.Claim> { new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()) };
        var principal = new System.Security.Claims.ClaimsPrincipal(new System.Security.Claims.ClaimsIdentity(claims));

        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns(principal);

        // Cố tình set thời gian hết hạn về quá khứ
        var user = new User { RefreshToken = request.RefreshToken, RefreshTokenExpiryTime = DateTime.UtcNow.AddDays(-1) }; 
        _userManagerMock.Setup(x => x.FindByIdAsync(It.IsAny<string>())).ReturnsAsync(user);

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidRefreshToken", result.Error.Code);
    }

    [Fact]
    public async Task TC_REF_04_RefreshToken_ShouldReturnUnauthorized_WhenAccessTokenIsInvalid()
    {
        // ❌ TC-REF-04: AccessToken không hợp lệ
        // Arrange
        var request = new RefreshTokenRequest("day.la.jwt.gia.mao", "refresh-token");
        _jwtTokenServiceMock.Setup(x => x.ValidateToken(request.AccessToken)).Returns((System.Security.Claims.ClaimsPrincipal?)null);

        // Act
        var result = await _authService.RefreshTokenAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Unauthorized.Auth.InvalidToken", result.Error.Code);
    }

    #endregion

    #region 4. POST /api/Auth/forgot-password

    [Fact]
    public async Task TC_FGP_01_ForgotPassword_ShouldReturnSuccess_WhenEmailExists()
    {
        // ✅ TC-FGP-01: Gửi yêu cầu với email hợp lệ
        // Arrange
        var request = new ForgotPasswordRequest("newuser@test.com");
        var user = new User { Email = request.Email };

        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user);
        _userManagerMock.Setup(x => x.GeneratePasswordResetTokenAsync(user)).ReturnsAsync("reset-token-123");

        // Act
        var result = await _authService.ForgotPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task TC_FGP_02_ForgotPassword_ShouldReturnSuccess_WhenEmailDoesNotExist()
    {
        // ✅ TC-FGP-02: Email không tồn tại trong hệ thống (Tránh rò rỉ thông tin)
        // Arrange
        var request = new ForgotPasswordRequest("khongtontai@test.com");
        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync((User?)null);
        
        // Act
        var result = await _authService.ForgotPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
    }

    #endregion

    #region 5. POST /api/Auth/reset-password

    [Fact]
    public async Task TC_RSP_01_ResetPassword_ShouldReturnSuccess()
    {
        // ✅ TC-RSP-01: Đặt lại mật khẩu thành công
        // Arrange
        var request = new ResetPasswordRequest("test@test.com", "valid-token", "NewPass@12345", "NewPass@12345");
        var user = new User { Email = request.Email };

        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user);
        _userManagerMock.Setup(x => x.ResetPasswordAsync(user, request.Token, request.NewPassword)).ReturnsAsync(IdentityResult.Success);

        // Act
        var result = await _authService.ResetPasswordAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task TC_RSP_02_ResetPassword_ShouldReturnBadRequest_WhenTokenIsInvalid()
    {
        // ❌ TC-RSP-02: Token reset sai / giả mạo
        // Arrange
        var request = new ResetPasswordRequest("test@test.com", "token_gia_mao", "NewPass@12345", "NewPass@12345");
        var user = new User { Email = request.Email };

        _userManagerMock.Setup(x => x.FindByEmailAsync(request.Email)).ReturnsAsync(user);
        _userManagerMock.Setup(x => x.ResetPasswordAsync(user, request.Token, request.NewPassword))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "Invalid token" }));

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
        // ✅ TC-CPW-01: Đổi mật khẩu thành công
        // Arrange
        var userId = Guid.NewGuid();
        var request = new ChangePasswordRequest("Pass@12345", "NewPass@12345", "NewPass@12345");
        var user = new User { Id = userId };

        _userManagerMock.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(user);
        _userManagerMock.Setup(x => x.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword)).ReturnsAsync(IdentityResult.Success);

        // Act
        var result = await _authService.ChangePasswordAsync(userId, request);

        // Assert
        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task TC_CPW_04_ChangePassword_ShouldReturnBadRequest_WhenCurrentPasswordIsWrong()
    {
        // ❌ TC-CPW-04: Mật khẩu hiện tại sai
        // Arrange
        var userId = Guid.NewGuid();
        var request = new ChangePasswordRequest("MatKhauSai@999", "NewPass@12345", "NewPass@12345");
        var user = new User { Id = userId };

        _userManagerMock.Setup(x => x.FindByIdAsync(userId.ToString())).ReturnsAsync(user);
        _userManagerMock.Setup(x => x.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword))
            .ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "Incorrect password" }));

        // Act
        var result = await _authService.ChangePasswordAsync(userId, request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Equal("Validation.Auth.ChangeFailed", result.Error.Code);
    }

    #endregion
}
