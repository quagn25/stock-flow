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
        var resetLink = $"{frontendUrl}/reset-password?email={Uri.EscapeDataString(toEmail)}&token={Uri.EscapeDataString(resetToken)}";

        _logger.LogInformation(
            "==========================================================\n" +
            "  [EMAIL DISPATCH] Password Reset Instructions\n" +
            "  To: {Email}\n" +
            "  Reset Link: {ResetLink}\n" +
            "==========================================================",
            toEmail, resetLink);

        return Task.CompletedTask;
    }
}
