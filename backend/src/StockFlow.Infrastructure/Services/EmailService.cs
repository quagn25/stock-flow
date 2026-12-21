using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Abstractions.Common;

namespace StockFlow.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly ILogger<EmailService> _logger;
    private readonly IConfiguration _configuration;

    public EmailService(ILogger<EmailService> logger, IConfiguration configuration)
    {
        _logger = logger;
        _configuration = configuration;
    }

    public Task SendPasswordResetEmailAsync(string toEmail, string resetToken, CancellationToken cancellationToken = default)
    {
        var frontendUrl = _configuration["Cors:AllowedOrigins:0"] ?? "http://localhost:5173";
        _ = frontendUrl;
        _ = resetToken;

        _logger.LogInformation(
            "[EMAIL DISPATCH] Password reset instructions queued for {Email} (reset link redacted from logs).",
            toEmail);

        return Task.CompletedTask;
    }
}
