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
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _authServiceMock = new Mock<IAuthService>();
        _controller = new AuthController(_authServiceMock.Object);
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
        
        // Mấu chốt: Xác nhận AuthService phải được gọi bằng ID lấy từ Token
        _authServiceMock.Verify(s => s.ChangePasswordAsync(userIdFromToken, request), Times.Once);
    }

    [Fact]
    public async Task ChangePassword_ShouldReturnUnauthorized_WhenTokenHasNoUserId()
    {
        // Trường hợp AccessToken bị hỏng / thiếu claim UserId
        // Arrange
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() }
        };
        
        var request = new ChangePasswordRequest("Old123!", "New123!", "New123!");

        // Act
        var result = await _controller.ChangePassword(request);

        // Assert
        Assert.IsType<UnauthorizedResult>(result);
    }

    [Fact]
    public async Task Logout_ShouldReturnOk_WhenAuthorized()
    {
        // Arrange
        var userIdFromToken = Guid.NewGuid();
        var claims = new List<Claim> { new Claim(ClaimTypes.NameIdentifier, userIdFromToken.ToString()) };
        var claimsPrincipal = new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth"));

        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = claimsPrincipal }
        };

        var request = new LogoutRequest("some-refresh-token");
        _authServiceMock.Setup(s => s.LogoutAsync(userIdFromToken, request.RefreshToken))
            .ReturnsAsync(Result.Success());

        // Act
        var result = await _controller.Logout(request);

        // Assert
        Assert.IsType<OkObjectResult>(result);
        _authServiceMock.Verify(s => s.LogoutAsync(userIdFromToken, request.RefreshToken), Times.Once);
    }

    [Fact]
    public async Task Logout_ShouldReturnUnauthorized_WhenNoUserIdInToken()
    {
        // Arrange
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal() }
        };

        // Act
        var result = await _controller.Logout(new LogoutRequest());

        // Assert
        Assert.IsType<UnauthorizedResult>(result);
    }
}
