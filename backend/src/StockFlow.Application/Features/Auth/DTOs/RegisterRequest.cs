namespace StockFlow.Application.Features.Auth.DTOs;

public record RegisterRequest(
    string FullName,
    string Email,
    string Password,
    string ConfirmPassword,
    string? PhoneNumber = null,
    bool AcceptTerms = true
);