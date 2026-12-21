using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using StockFlow.Application.Features.Auth.DTOs;

namespace StockFlow.IntegrationTests.Auth;

[Trait("Feature", "Auth")]
public class AuthEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public AuthEndpointsTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Register_WithValidData_ReturnsOk()
    {
        var request = new RegisterRequest(
            "Test User",
            $"test{Guid.NewGuid()}@example.com",
            "Password123!",
            "Password123!"
        );

        var response = await _client.PostAsJsonAsync("/api/Auth/register", request);

        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.AccessToken);
    }
    
    [Fact]
    public async Task Login_WithValidCredentials_ReturnsOkAndToken()
    {
        var email = $"testlogin{Guid.NewGuid()}@example.com";
        var password = "Password123!";
        
        await _client.PostAsJsonAsync("/api/Auth/register", new RegisterRequest("Test LoginUser", email, password, password));

        var response = await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, password));

        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.AccessToken);
    }

    [Fact]
    public async Task Login_WithInvalidPassword_ReturnsUnauthorized()
    {
        var email = $"invalidpass{Guid.NewGuid()}@example.com";
        await _client.PostAsJsonAsync("/api/Auth/register", new RegisterRequest("Test User", email, "ValidPass123!", "ValidPass123!"));

        var response = await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, "WrongPass123!"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode); // Our implementation explicitly returns Unauthorized for invalid credentials
    }

    [Fact]
    public async Task Login_MultipleFailedAttempts_ShouldLockOutAccount()
    {
        var email = $"lockout{Guid.NewGuid()}@example.com";
        await _client.PostAsJsonAsync("/api/Auth/register", new RegisterRequest("Lockout User", email, "ValidPass123!", "ValidPass123!"));

        // Try 5 failed logins
        for (int i = 0; i < 5; i++)
        {
            await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, "WrongPass123!"));
        }

        // The next attempt should return Conflict due to Lockout
        var response = await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, "ValidPass123!"));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode); // LockedOut returns Error.Conflict, which is mapped to Unauthorized in AuthController
    }

    private static string ExtractRefreshTokenCookie(HttpResponseMessage response)
    {
        Assert.True(response.Headers.TryGetValues("Set-Cookie", out var cookies));
        var rtCookie = cookies!.First(c => c.StartsWith("refreshToken=", StringComparison.OrdinalIgnoreCase));
        return rtCookie.Split(';')[0]["refreshToken=".Length..];
    }

    [Fact]
    public async Task RefreshToken_WithValidTokens_ReturnsNewTokens()
    {
        var email = $"refresh{Guid.NewGuid()}@example.com";
        var password = "Password123!";
        
        await _client.PostAsJsonAsync("/api/Auth/register", new RegisterRequest("Refresh User", email, password, password));
        var loginResponse = await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, password));
        
        var tokens = await loginResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(tokens);
        var refreshTokenCookie = ExtractRefreshTokenCookie(loginResponse);

        var refreshMsg = new HttpRequestMessage(HttpMethod.Post, "/api/Auth/refresh-token")
        {
            Content = JsonContent.Create(new RefreshTokenRequest(tokens.AccessToken, string.Empty))
        };
        refreshMsg.Headers.Add("Cookie", $"refreshToken={refreshTokenCookie}");
        var response = await _client.SendAsync(refreshMsg);

        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.AccessToken);
        Assert.NotEqual(tokens.AccessToken, result.AccessToken);
    }

    [Fact]
    public async Task ForgotPassword_AlwaysReturnsOk_ToPreventEmailEnumeration()
    {
        var request = new ForgotPasswordRequest($"nonexistent{Guid.NewGuid()}@example.com");

        var response = await _client.PostAsJsonAsync("/api/Auth/forgot-password", request);

        // Even though email doesn't exist, it should return OK to not reveal information
        response.EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task Logout_RevokesRefreshToken_AndPreventsFurtherRefresh()
    {
        var email = $"logout{Guid.NewGuid()}@example.com";
        var password = "Password123!";
        
        await _client.PostAsJsonAsync("/api/Auth/register", new RegisterRequest("Logout User", email, password, password));
        var loginResponse = await _client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, password));
        var tokens = await loginResponse.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(tokens);
        var refreshTokenCookie = ExtractRefreshTokenCookie(loginResponse);

        // Request logout using X-Test-UserId to identify the user
        var logoutRequest = new HttpRequestMessage(HttpMethod.Post, "/api/Auth/logout");
        logoutRequest.Headers.Add("X-Test-UserId", tokens.UserId.ToString());
        logoutRequest.Headers.Add("Cookie", $"refreshToken={refreshTokenCookie}");

        var logoutResponse = await _client.SendAsync(logoutRequest);
        logoutResponse.EnsureSuccessStatusCode();

        // Refresh token cookie should now be rejected as unauthorized
        var refreshMsg = new HttpRequestMessage(HttpMethod.Post, "/api/Auth/refresh-token")
        {
            Content = JsonContent.Create(new RefreshTokenRequest(tokens.AccessToken, string.Empty))
        };
        refreshMsg.Headers.Add("Cookie", $"refreshToken={refreshTokenCookie}");
        var refreshResponse = await _client.SendAsync(refreshMsg);
        Assert.Equal(HttpStatusCode.Unauthorized, refreshResponse.StatusCode);
    }
}
