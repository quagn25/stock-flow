namespace StockFlow.Application.Features.Auth.DTOs;

public record ResetPasswordRequest(string Email, string Token, string NewPassword, string ConfirmPassword);
