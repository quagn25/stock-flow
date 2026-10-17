using Google.Apis.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Common.Models;

namespace StockFlow.Infrastructure.Identity;

public class GoogleAuthService : IGoogleAuthService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<GoogleAuthService> _logger;

    public GoogleAuthService(IConfiguration configuration, ILogger<GoogleAuthService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<Result<GoogleUserInfo>> VerifyTokenAsync(string idToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(idToken))
        {
            return Error.Validation("Auth.InvalidGoogleToken", "Token Google không được để trống.");
        }

        try
        {
            var clientId = _configuration["Authentication:Google:ClientId"];
            var settings = new GoogleJsonWebSignature.ValidationSettings();

            if (!string.IsNullOrWhiteSpace(clientId) && !clientId.Contains("YOUR_GOOGLE_CLIENT_ID", StringComparison.OrdinalIgnoreCase))
            {
                settings.Audience = [clientId];
            }

            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, settings);

            if (payload == null || string.IsNullOrWhiteSpace(payload.Email))
            {
                return Error.Unauthorized("Auth.InvalidGoogleToken", "Không thể xác thực thông tin tài khoản Google.");
            }

            return new GoogleUserInfo(
                payload.Email,
                string.IsNullOrWhiteSpace(payload.Name) ? payload.Email.Split('@')[0] : payload.Name,
                payload.Picture,
                payload.Subject
            );
        }
        catch (InvalidJwtException ex)
        {
            _logger.LogWarning(ex, "Xác thực Google ID Token thất bại do token không hợp lệ hoặc hết hạn.");
            return Error.Unauthorized("Auth.InvalidGoogleToken", "Token Google không hợp lệ hoặc đã hết hạn.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi xảy ra khi xác thực Google ID Token.");
            return Error.Failure("Auth.GoogleAuthFailed", "Không thể hoàn tất xác thực với Google vào lúc này.");
        }
    }
}
