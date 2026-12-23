using Microsoft.AspNetCore.RateLimiting;
using StackExchange.Redis;

namespace StockFlow.API.Middleware;

public sealed record RateLimitPolicyRule(int PermitLimit, TimeSpan Window);

/// <summary>
/// Distributed fixed-window rate limiter backed by Redis (Lua atomic INCR + PEXPIRE).
/// Applies only when ConnectionStrings:Redis is configured; otherwise ASP.NET Core in-memory
/// AddRateLimiter handles single-instance enforcement.
/// </summary>
public sealed class RedisRateLimitMiddleware
{
    private const string IncrementScript = """
        local current = redis.call('INCR', KEYS[1])
        if current == 1 then
            redis.call('PEXPIRE', KEYS[1], ARGV[1])
        end
        return current
        """;

    private readonly RequestDelegate _next;
    private readonly IConnectionMultiplexer _redis;
    private readonly IReadOnlyDictionary<string, RateLimitPolicyRule> _policies;
    private readonly ILogger<RedisRateLimitMiddleware> _logger;

    public RedisRateLimitMiddleware(
        RequestDelegate next,
        IConnectionMultiplexer redis,
        IReadOnlyDictionary<string, RateLimitPolicyRule> policies,
        ILogger<RedisRateLimitMiddleware> logger)
    {
        _next = next;
        _redis = redis;
        _policies = policies;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var endpoint = context.GetEndpoint();
        var attribute = endpoint?.Metadata.GetMetadata<EnableRateLimitingAttribute>();
        if (attribute is null || string.IsNullOrWhiteSpace(attribute.PolicyName) ||
            !_policies.TryGetValue(attribute.PolicyName, out var rule))
        {
            await _next(context);
            return;
        }

        var partitionKey = attribute.PolicyName == "AdminSensitiveRateLimit"
            ? context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
              ?? context.Connection.RemoteIpAddress?.ToString()
              ?? "unknown"
            : context.Connection.RemoteIpAddress?.ToString() ?? "unknown";

        var windowSeconds = Math.Max(1, (long)rule.Window.TotalSeconds);
        var windowBucket = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / windowSeconds;
        var redisKey = $"rl:{attribute.PolicyName}:{partitionKey}:{windowBucket}";

        try
        {
            var db = _redis.GetDatabase();
            var count = (long)await db.ScriptEvaluateAsync(
                IncrementScript,
                [(RedisKey)redisKey],
                [(RedisValue)(long)rule.Window.TotalMilliseconds]);

            if (count > rule.PermitLimit)
            {
                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.Response.Headers.RetryAfter = windowSeconds.ToString();
                await context.Response.WriteAsJsonAsync(new
                {
                    code = "RateLimit.Exceeded",
                    description = "Quá nhiều yêu cầu. Vui lòng thử lại sau."
                });
                return;
            }
        }
        catch (RedisException ex)
        {
            // Fail-open to avoid total outage if Redis blips; in-memory limiter still guards the instance.
            _logger.LogWarning(ex, "Redis rate limiter unavailable for policy {PolicyName}; falling back to in-memory limiter.", attribute.PolicyName);
        }

        await _next(context);
    }
}
