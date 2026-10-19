namespace StockFlow.Application.Features.Auth.DTOs;

public record GoogleLoginRequest(
    string IdToken,
    bool RememberMe = false
);
