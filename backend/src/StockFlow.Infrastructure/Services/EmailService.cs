using System.Net;
using System.Net.Mail;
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

    public async Task SendPasswordResetEmailAsync(
        string toEmail,
        string resetToken,
        CancellationToken cancellationToken = default)
    {
        var smtpHost = _configuration["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(smtpHost))
        {
            _logger.LogWarning(
                "[EMAIL SKIPPED] Smtp:Host is not configured; password reset email was not sent for {Email} (reset link redacted from logs).",
                toEmail);
            return;
        }

        var smtpPort = _configuration.GetValue("Smtp:Port", 587);
        var enableSsl = _configuration.GetValue("Smtp:EnableSsl", true);
        var username = _configuration["Smtp:Username"];
        var password = _configuration["Smtp:Password"];
        var fromEmail = _configuration["Smtp:FromEmail"];
        var fromName = _configuration["Smtp:FromName"] ?? "StockFlow";

        if (string.IsNullOrWhiteSpace(fromEmail))
        {
            _logger.LogWarning(
                "[EMAIL SKIPPED] Smtp:FromEmail is not configured; password reset email was not sent for {Email}.",
                toEmail);
            return;
        }

        var frontendUrl = (_configuration["Cors:AllowedOrigins:0"] ?? "http://localhost:5173").TrimEnd('/');
        var resetUrl =
            $"{frontendUrl}/reset-password?email={Uri.EscapeDataString(toEmail)}&token={Uri.EscapeDataString(resetToken)}";
        var encodedResetUrl = WebUtility.HtmlEncode(resetUrl);

        using var message = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = "StockFlow — Đặt lại mật khẩu",
            IsBodyHtml = true,
            Body = $"""
                <p>Xin chào,</p>
                <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản StockFlow của bạn.</p>
                <p>Vui lòng nhấn vào liên kết sau để đặt mật khẩu mới:</p>
                <p><a href="{encodedResetUrl}">Đặt lại mật khẩu</a></p>
                <p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
                """
        };
        message.To.Add(toEmail);

        using var client = new SmtpClient(smtpHost, smtpPort)
        {
            EnableSsl = enableSsl,
            Timeout = 15000
        };

        if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
        {
            client.Credentials = new NetworkCredential(username, password);
        }

        await client.SendMailAsync(message, cancellationToken);

        _logger.LogInformation(
            "[EMAIL SENT] Password reset email dispatched via SMTP for {Email} (reset link redacted from logs).",
            toEmail);
    }
}
