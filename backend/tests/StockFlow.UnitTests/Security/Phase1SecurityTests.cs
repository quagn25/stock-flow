using Google.Apis.Auth;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.API.Extensions;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Services;
using System.Reflection;

namespace StockFlow.UnitTests.Security;

public class Phase1SecurityTests
{
    private sealed class TestableGoogleAuthService(
        IConfiguration configuration,
        ILogger<GoogleAuthService> logger,
        GoogleJsonWebSignature.Payload payloadToReturn)
        : GoogleAuthService(configuration, logger)
    {
        protected override Task<GoogleJsonWebSignature.Payload?> ValidateIdTokenAsync(
            string idToken,
            GoogleJsonWebSignature.ValidationSettings settings)
            => Task.FromResult<GoogleJsonWebSignature.Payload?>(payloadToReturn);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com")]
    public async Task VerifyTokenAsync_WhenClientIdMissingOrPlaceholder_ReturnsFailure(string clientId)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Authentication:Google:ClientId"] = clientId
            })
            .Build();
        var logger = Mock.Of<ILogger<GoogleAuthService>>();
        var payload = new GoogleJsonWebSignature.Payload
        {
            Email = "user@example.com",
            EmailVerified = true,
            Subject = "sub-123"
        };
        var service = new TestableGoogleAuthService(config, logger, payload);

        var result = await service.VerifyTokenAsync("fake-token");

        Assert.True(result.IsFailure);
    }

    [Fact]
    public async Task VerifyTokenAsync_WhenEmailNotVerified_ReturnsUnauthorized()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Authentication:Google:ClientId"] = "real-client-id-12345.apps.googleusercontent.com"
            })
            .Build();
        var logger = Mock.Of<ILogger<GoogleAuthService>>();
        var payload = new GoogleJsonWebSignature.Payload
        {
            Email = "user@example.com",
            EmailVerified = false,
            Subject = "sub-123"
        };
        var service = new TestableGoogleAuthService(config, logger, payload);

        var result = await service.VerifyTokenAsync("fake-token");

        Assert.True(result.IsFailure);
        Assert.Contains("Unauthorized", result.Error.Code);
    }

    [Fact]
    public async Task SendPasswordResetEmailAsync_DoesNotLogRawToken()
    {
        var loggedMessages = new List<string>();
        var loggerMock = new Mock<ILogger<EmailService>>();
        loggerMock.Setup(x => x.Log(
                It.IsAny<LogLevel>(),
                It.IsAny<EventId>(),
                It.IsAny<It.IsAnyType>(),
                It.IsAny<Exception?>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()))
            .Callback(new InvocationAction(invocation =>
            {
                var state = invocation.Arguments[2];
                var formatter = invocation.Arguments[4];
                var method = formatter.GetType().GetMethod("Invoke");
                var msg = method?.Invoke(formatter, [state, invocation.Arguments[3]]) as string;
                if (msg != null) loggedMessages.Add(msg);
            }));

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Cors:AllowedOrigins:0"] = "https://stockflow.vn"
            })
            .Build();

        var service = new EmailService(loggerMock.Object, config);
        const string secretToken = "SUPER-SECRET-RESET-TOKEN+123/XYZ=";

        await service.SendPasswordResetEmailAsync("user@stockflow.vn", secretToken);

        Assert.NotEmpty(loggedMessages);
        var combined = string.Join("\n", loggedMessages);
        Assert.DoesNotContain(secretToken, combined);
        Assert.DoesNotContain(Uri.EscapeDataString(secretToken), combined);
    }

    [Fact]
    public void ApiServiceExtensions_DoesNotClearKnownProxiesOrNetworks_ByDefault()
    {
        var services = new ServiceCollection();
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = "this-is-a-test-secret-key-with-at-least-32-chars",
                ["Jwt:Issuer"] = "StockFlow",
                ["Jwt:Audience"] = "StockFlow"
            })
            .Build();

        services.AddApiServices(config);
        using var provider = services.BuildServiceProvider();
        var forwardedOptions = provider.GetRequiredService<IOptions<ForwardedHeadersOptions>>().Value;

        Assert.NotEmpty(forwardedOptions.KnownIPNetworks);
    }

    [Theory]
    [InlineData(typeof(AuthController), nameof(AuthController.RefreshToken), "AuthRateLimit")]
    [InlineData(typeof(AuthController), nameof(AuthController.ResetPassword), "AuthRateLimit")]
    [InlineData(typeof(CouponsController), nameof(CouponsController.ValidateCoupon), "CouponValidateRateLimit")]
    [InlineData(typeof(PaymentWebhooksController), nameof(PaymentWebhooksController.HandleVnPayWebhook), "PaymentWebhookRateLimit")]
    [InlineData(typeof(AdminUsersController), nameof(AdminUsersController.UpdateUserProfile), "AdminSensitiveRateLimit")]
    public void SensitiveEndpoints_HaveExpectedRateLimitAttribute(Type controllerType, string methodName, string expectedPolicy)
    {
        var method = controllerType.GetMethod(methodName, BindingFlags.Public | BindingFlags.Instance);
        Assert.NotNull(method);
        var attr = method.GetCustomAttribute<EnableRateLimitingAttribute>()
                   ?? controllerType.GetCustomAttribute<EnableRateLimitingAttribute>();
        Assert.NotNull(attr);
        Assert.Equal(expectedPolicy, attr.PolicyName);
    }
}
