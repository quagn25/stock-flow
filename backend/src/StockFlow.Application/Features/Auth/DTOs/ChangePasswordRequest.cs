namespace StockFlow.Application.Features.Auth.DTOs;

public record ChangePasswordRequest(string CurrentPassword, string NewPassword, string ConfirmPassword);
