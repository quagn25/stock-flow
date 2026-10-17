namespace StockFlow.Application.Features.Auth.DTOs;

public record LoginRequest(
    string Email,
    string Password,
    bool RememberMe = false
);
