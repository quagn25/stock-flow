using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Auth.DTOs;
using System.Security.Claims;

namespace StockFlow.UnitTests.API.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _authServiceMock;
    private readonly Mock<IIdentityService> _identityServiceMock;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _authServiceMock = new Mock<IAuthService>();
        _identityServiceMock = new Mock<IIdentityService>();
        _controller = new AuthController(_authServiceMock.Object, _identityServiceMock.Object);
    }

    [Fact]
    public async Task TC_CPW_07_ChangePassword_ShouldUseUserIdFromTokenClaim()
    {
        // 🔒 TC-CPW-07: AccessToken của User A không được đổi pass của User B
        // Giải thích: Việc chống Fake UserId được đảm bảo ở dòng 64 Controller:
        // var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        // Unit Test này chứng minh Controller thực sự lấy ID từ token.
        
        // Arrange
        var userIdFromToken = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userIdFromToken.ToString()) };
        var claimsPrincipal = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth"));

        // Gắn token giả vào Controller
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        var request = new ChangePasswordRequest("Old123!", "New123!", "New123!");
        
        _authServiceMock.Setup(s => s.ChangePasswordAsync(userIdFromToken, request))
            .ReturnsAsync(Result.Success());

        // Act
        var result = await _controller.ChangePassword(request);

        // Assert
        Assert.IsType<OkObjectResult>(result);
        _authServiceMock.Verify(s => s.ChangePasswordAsync(userIdFromToken, request), Times.Once);
    }

    [Fact]
    public async Task ChangePassword_ShouldReturnUnauthorized_WhenNoUserIdInToken()
    {
        // Arrange
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() } // Không có claim gì
        };

        var request = new ChangePasswordRequest("Old123!", "New123!", "New123!");

        // Act
        var result = await _controller.ChangePassword(request);

        // Assert
        Assert.IsType<UnauthorizedResult>(result);
    }

    [Fact]
    public async Task ChangePassword_ShouldReturnBadRequest_WhenServiceFails()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userId.ToString()) };
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth")) }
        };

        var request = new ChangePasswordRequest("WrongOldPass!", "New123!", "New123!");
        _authServiceMock.Setup(s => s.ChangePasswordAsync(userId, request))
            .ReturnsAsync(Error.Validation("Auth.WrongPassword", "Mật khẩu cũ không chính xác."));

        // Act
        var result = await _controller.ChangePassword(request);

        // Assert
        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public async Task Logout_ShouldUseUserIdFromTokenClaim()
    {
        // Arrange
        var userIdFromToken = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userIdFromToken.ToString()) };
        var claimsPrincipal = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth"));

        var httpContext = new DefaultHttpContext { User = claimsPrincipal };
        httpContext.Request.Headers.Cookie = "refreshToken=some-refresh-token";
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = httpContext
        };

        _authServiceMock.Setup(s => s.LogoutAsync(userIdFromToken, "some-refresh-token"))
            .ReturnsAsync(Result.Success());

        // Act
        var result = await _controller.Logout();

        // Assert
        Assert.IsType<OkObjectResult>(result);
        _authServiceMock.Verify(s => s.LogoutAsync(userIdFromToken, "some-refresh-token"), Times.Once);
    }

    [Fact]
    public async Task Logout_ShouldReturnOk_WhenNoUserIdInToken_ToClearCookie()
    {
        // Arrange
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() }
        };

        // Act
        var result = await _controller.Logout();

        // Assert — Wave B: allow expired/anonymous logout to clear HttpOnly refresh cookie
        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public async Task GetCurrentUser_ShouldReturnOk_WhenUserExists()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userId.ToString()) };
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth")) }
        };

        var userDto = new IdentityUserDto(
            userId,
            "admin@stockflow.vn",
            "Quản trị viên",
            true,
            false,
            new List<string> { "Admin" },
            "0988888888");

        _identityServiceMock.Setup(s => s.GetUserByIdAsync(userId))
            .ReturnsAsync(userDto);

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);
    }

    [Fact]
    public async Task GetCurrentUser_ShouldReturnUnauthorized_WhenNoUserIdInToken()
    {
        // Arrange
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() }
        };

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        Assert.IsType<UnauthorizedResult>(result);
    }

    [Fact]
    public async Task GetCurrentUser_ShouldReturnNotFound_WhenUserDoesNotExist()
    {
        // Arrange
        var userId = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userId.ToString()) };
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth")) }
        };

        _identityServiceMock.Setup(s => s.GetUserByIdAsync(userId))
            .ReturnsAsync(Error.NotFound("Auth.UserNotFound", "Không tìm thấy người dùng."));

        // Act
        var result = await _controller.GetCurrentUser();

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);
    }
}
