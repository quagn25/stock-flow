// Pattern (Strategy): Application layer không biết JWT được tạo bằng HMAC hay RSA. 
// Có thể swap sang provider khác mà không sửa business logic.

using System.Security.Claims;

namespace StockFlow.Application.Abstractions.Identity;
public interface IJwtTokenService
{
    string GenerateAccessToken(Guid userId, string email, string fullName, IList<string> roles);
    string GenerateAccessToken(Guid userId, string email, string fullName, IList<string> roles, string? securityStamp)
        => GenerateAccessToken(userId, email, fullName, roles);
    string GenerateRefreshToken();
    ClaimsPrincipal? ValidateToken(string token);
}