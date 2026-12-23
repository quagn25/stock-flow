using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using StockFlow.Application.Abstractions.Common;

namespace StockFlow.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly ILogger<EmailService> _logger;
    private readonly IConfiguration _configuration;
    private readonly HttpClient _httpClient;

    public EmailService(
        ILogger<EmailService> logger,
        IConfiguration configuration,
        HttpClient? httpClient = null)
    {
        _logger = logger;
        _configuration = configuration;
        _httpClient = httpClient ?? new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
    }

    public async Task SendPasswordResetEmailAsync(
        string toEmail,
        string resetToken,
        CancellationToken cancellationToken = default)
    {
        var frontendUrl = (_configuration["Cors:AllowedOrigins:0"] ?? "http://localhost:5173").TrimEnd('/');
        var resetUrl =
            $"{frontendUrl}/reset-password?email={Uri.EscapeDataString(toEmail)}&token={Uri.EscapeDataString(resetToken)}";
        var encodedResetUrl = WebUtility.HtmlEncode(resetUrl);

        const string subject = "StockFlow — Đặt lại mật khẩu";
        var htmlBody = $"""
            <p>Xin chào,</p>
            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản StockFlow của bạn.</p>
            <p>Vui lòng nhấn vào liên kết sau để đặt mật khẩu mới:</p>
            <p><a href="{encodedResetUrl}">Đặt lại mật khẩu</a></p>
            <p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
            """;

        // Ưu tiên Google Apps Script Web App (HTTPS port 443) để hoạt động ổn định trên cloud chặn SMTP (vd Railway)
        var webhookUrl = _configuration["GoogleAppsScript:WebhookUrl"];
        if (!string.IsNullOrWhiteSpace(webhookUrl))
        {
            await SendViaGoogleAppsScriptAsync(webhookUrl.Trim(), toEmail, subject, htmlBody, cancellationToken);
            return;
        }

        await SendViaSmtpAsync(toEmail, subject, htmlBody, cancellationToken);
    }

    private async Task SendViaGoogleAppsScriptAsync(
        string webhookUrl,
        string toEmail,
        string subject,
        string htmlBody,
        CancellationToken cancellationToken)
    {
        var secret = _configuration["GoogleAppsScript:Secret"];
        var fromName = _configuration["GoogleAppsScript:FromName"];
        if (string.IsNullOrWhiteSpace(fromName))
            fromName = "StockFlow";

        if (string.IsNullOrWhiteSpace(secret))
        {
            _logger.LogWarning(
                "[EMAIL SKIPPED] GoogleAppsScript:Secret is not configured; password reset email was not sent for {Email}.",
                toEmail);
            return;
        }

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(
                webhookUrl,
                new
                {
                    secret = secret.Trim(),
                    to = toEmail,
                    subject,
                    html = htmlBody,
                    fromName = fromName.Trim()
                },
                cancellationToken);

            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError(
                    "[EMAIL FAILED] Google Apps Script returned {StatusCode} for {Email}.",
                    (int)response.StatusCode,
                    toEmail);
                return;
            }

            if (responseBody.Contains("\"ok\":false", StringComparison.OrdinalIgnoreCase))
            {
                _logger.LogError(
                    "[EMAIL FAILED] Google Apps Script rejected request for {Email}: {Error}",
                    toEmail,
                    responseBody);
                return;
            }

            _logger.LogInformation(
                "[EMAIL SENT] Password reset email dispatched via Google Apps Script for {Email} (reset link redacted from logs).",
                toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "[EMAIL FAILED] Error dispatching password reset email via Google Apps Script for {Email}.",
                toEmail);
        }
    }

    private async Task SendViaSmtpAsync(
        string toEmail,
        string subject,
        string htmlBody,
        CancellationToken cancellationToken)
    {
        var smtpHost = _configuration["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(smtpHost))
        {
            _logger.LogWarning(
                "[EMAIL SKIPPED] Neither GoogleAppsScript:WebhookUrl nor Smtp:Host is configured; password reset email was not sent for {Email} (reset link redacted from logs).",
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

        try
        {
            using var message = new MailMessage
            {
                From = new MailAddress(fromEmail.Trim(), fromName),
                Subject = subject,
                IsBodyHtml = true,
                Body = htmlBody
            };
            message.To.Add(toEmail);

            using var client = new SmtpClient(smtpHost.Trim(), smtpPort)
            {
                EnableSsl = enableSsl,
                Timeout = 15000
            };

            if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
            {
                client.Credentials = new NetworkCredential(username.Trim(), password);
            }

            await client.SendMailAsync(message, cancellationToken);

            _logger.LogInformation(
                "[EMAIL SENT] Password reset email dispatched via SMTP for {Email} (reset link redacted from logs).",
                toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "[EMAIL FAILED] Error dispatching password reset email via SMTP for {Email}.",
                toEmail);
        }
    }
}
