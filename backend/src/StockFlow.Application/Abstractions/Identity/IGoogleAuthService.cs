using StockFlow.Application.Common.Models;

namespace StockFlow.Application.Abstractions.Identity;

public record GoogleUserInfo(
    string Email,
    string Name,
    string? Picture,
    string Subject
);

public interface IGoogleAuthService
{
    Task<Result<GoogleUserInfo>> VerifyTokenAsync(string idToken, CancellationToken cancellationToken = default);
}
