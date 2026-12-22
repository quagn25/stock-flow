using StockFlow.Application.Common.Models;

namespace StockFlow.Application.Abstractions.Identity;

public enum RefreshTokenStatus
{
    Valid,
    Expired,
    Invalid,
    ReusedCompromised
}

public record RefreshTokenValidationResult(RefreshTokenStatus Status);

public interface IRefreshTokenService
{
    Task SaveRefreshTokenAsync(Guid userId, string token, DateTime expiryTime, CancellationToken cancellationToken = default);
    Task<RefreshTokenValidationResult> ValidateAndRotateRefreshTokenAsync(Guid userId, string oldToken, string newToken, DateTime newExpiryTime, CancellationToken cancellationToken = default);
    Task RevokeRefreshTokenAsync(Guid userId, string? token = null, CancellationToken cancellationToken = default);
    Task<Guid?> FindUserIdByRefreshTokenAsync(string token, CancellationToken cancellationToken = default) => Task.FromResult<Guid?>(null);
}
