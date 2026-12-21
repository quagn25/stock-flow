using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.IntegrationTests.Security;

public class Phase3IntegrationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task RefreshTokenService_StoresHashedToken_NotPlaintext()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        var user = new User { Email = $"rt-{Guid.NewGuid():N}@test.local", UserName = $"rt-{Guid.NewGuid():N}@test.local", FullName = "RT Test" };
        await userManager.CreateAsync(user, "Pass@12345");

        var rtService = new RefreshTokenService(db, userManager);
        const string rawToken = "RAW-REFRESH-TOKEN-VALUE-12345";
        await rtService.SaveRefreshTokenAsync(user.Id, rawToken, DateTime.UtcNow.AddDays(7));

        var storedRows = await db.UserRefreshTokens.Where(t => t.UserId == user.Id).ToListAsync();
        Assert.Single(storedRows);
        Assert.NotEqual(rawToken, storedRows[0].Token);

        var refreshedUser = await userManager.FindByIdAsync(user.Id.ToString());
        Assert.NotEqual(rawToken, refreshedUser!.RefreshToken);

        var rotate = await rtService.ValidateAndRotateRefreshTokenAsync(user.Id, rawToken, "RAW-NEW-TOKEN-99999", DateTime.UtcNow.AddDays(7));
        Assert.Equal(StockFlow.Application.Abstractions.Identity.RefreshTokenStatus.Valid, rotate.Status);
    }
}
