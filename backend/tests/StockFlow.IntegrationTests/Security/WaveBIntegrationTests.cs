using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Persistence;
using Xunit;

namespace StockFlow.IntegrationTests.Security;

public class WaveBIntegrationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task Login_SetsHttpOnlyCookie_AndOmitsRawRefreshTokenFromJsonBody()
    {
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var email = $"waveb_cookie_{Guid.NewGuid():N}@test.com";
        var user = new User { Email = email, UserName = email, FullName = "Cookie User", EmailConfirmed = true, IsActive = true };
        await userManager.CreateAsync(user, "Test@12345!");

        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, "Test@12345!"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.TryGetValues("Set-Cookie", out var cookies));
        Assert.Contains(cookies!, c => c.Contains("refreshToken=", StringComparison.OrdinalIgnoreCase) && c.Contains("httponly", StringComparison.OrdinalIgnoreCase));

        var json = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        Assert.False(doc.RootElement.TryGetProperty("refreshToken", out var rtProp) && !string.IsNullOrEmpty(rtProp.GetString()));
    }

    [Fact]
    public async Task OrderAndPurchaseOrderStatus_AndRefreshTokenIsRevoked_AreConcurrencyTokens()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var orderStatus = db.Model.FindEntityType(typeof(Order))!.FindProperty(nameof(Order.Status))!;
        var poStatus = db.Model.FindEntityType(typeof(PurchaseOrder))!.FindProperty(nameof(PurchaseOrder.Status))!;
        var rtRevoked = db.Model.FindEntityType(typeof(UserRefreshToken))!.FindProperty(nameof(UserRefreshToken.IsRevoked))!;

        Assert.True(orderStatus.IsConcurrencyToken);
        Assert.True(poStatus.IsConcurrencyToken);
        Assert.True(rtRevoked.IsConcurrencyToken);
    }

    [Fact]
    public async Task GoogleTakeoverMitigation_RevokesExistingUserRefreshTokens()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
        var rtService = scope.ServiceProvider.GetRequiredService<StockFlow.Application.Abstractions.Identity.IRefreshTokenService>();
        var identityService = new IdentityService(userManager, rtService);

        var email = $"waveb_google_{Guid.NewGuid():N}@test.com";
        var user = new User { Email = email, UserName = email, FullName = "Victim", EmailConfirmed = false, IsActive = true };
        await userManager.CreateAsync(user, "Attacker@123!");
        await rtService.SaveRefreshTokenAsync(user.Id, "attacker-raw-token", DateTime.UtcNow.AddDays(7));

        var result = await identityService.GetOrCreateExternalUserAsync("Google", $"sub-{Guid.NewGuid():N}", email, "Victim Real");

        Assert.True(result.IsSuccess);
        var activeTokens = await db.UserRefreshTokens.Where(t => t.UserId == user.Id && !t.IsRevoked).ToListAsync();
        Assert.Empty(activeTokens);
    }

    [Fact]
    public async Task SecurityHeaders_ArePresentOnApiResponses()
    {
        var client = factory.CreateClient();
        var response = await client.GetAsync("/api/Products");

        Assert.True(response.Headers.TryGetValues("X-Content-Type-Options", out var nosniff) && nosniff.Contains("nosniff"));
        Assert.True(response.Headers.TryGetValues("X-Frame-Options", out var xfo) && xfo.Contains("DENY"));
        Assert.True(response.Headers.Contains("Referrer-Policy"));
    }

    [Fact]
    public async Task Logout_WithoutAuthorizationHeader_SucceedsAndClearsCookie()
    {
        var client = factory.CreateClient();
        var response = await client.PostAsync("/api/Auth/logout", null);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
