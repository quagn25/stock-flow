namespace StockFlow.Application.Features.Auth.DTOs;

public record AuthResponse(string AccessToken, string RefreshToken, DateTime ExpiresAt, Guid UserId, string Email, string FullName, IList<string> Roles);