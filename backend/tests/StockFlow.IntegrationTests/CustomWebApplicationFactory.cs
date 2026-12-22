using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.IntegrationTests;

public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Jwt:SecretKey", "integration-test-jwt-secret-key-at-least-32-chars!!");
        builder.UseSetting("Jwt:Issuer", "StockFlowTest");
        builder.UseSetting("Jwt:Audience", "StockFlowTestUsers");
        builder.UseSetting("PaymentGateways:MoMoAccessKey", "TEST_MOMO_ACCESS_KEY");
        builder.UseSetting("RateLimiting:AuthPermitLimit", "500");

        builder.ConfigureServices(services =>
        {
            // Remove the app's DbContextOptions registration.
            var dbContextOptions = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            if (dbContextOptions != null)
            {
                services.Remove(dbContextOptions);
            }

            var genericDbContextOptions = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions));
            if (genericDbContextOptions != null)
            {
                services.Remove(genericDbContextOptions);
            }

            // Register DbContextOptions directly instead of AddDbContext to avoid registering InMemory provider services alongside MySql provider services in the app service container.
            services.AddSingleton<DbContextOptions<AppDbContext>>(sp =>
            {
                return new DbContextOptionsBuilder<AppDbContext>()
                    .UseInMemoryDatabase("InMemoryDbForTesting")
                    .Options;
            });

            services.AddSingleton<DbContextOptions>(sp => sp.GetRequiredService<DbContextOptions<AppDbContext>>());

            // Add Fake Authentication
            services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = StockFlow.IntegrationTests.Auth.FakeAuthHandler.AuthenticationScheme;
                options.DefaultChallengeScheme = StockFlow.IntegrationTests.Auth.FakeAuthHandler.AuthenticationScheme;
            })
                .AddScheme<Microsoft.AspNetCore.Authentication.AuthenticationSchemeOptions, StockFlow.IntegrationTests.Auth.FakeAuthHandler>(
                    StockFlow.IntegrationTests.Auth.FakeAuthHandler.AuthenticationScheme, options => { });
                    
            // Ensure the database is created.
            var sp = services.BuildServiceProvider();
            using (var scope = sp.CreateScope())
            {
                var scopedServices = scope.ServiceProvider;
                var db = scopedServices.GetRequiredService<AppDbContext>();
                db.Database.EnsureCreated();
            }
        });
    }
}
