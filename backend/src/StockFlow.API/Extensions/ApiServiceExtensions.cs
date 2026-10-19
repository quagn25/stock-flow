using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;
using StockFlow.API.Middleware;

namespace StockFlow.API.Extensions;

public static class ApiServiceExtensions
{
    public static IServiceCollection AddApiServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddControllers();

        services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });

        AddAuthentication(services, configuration);  // JWT Bearer
        AddAuthorization(services);
        AddCors(services, configuration);
        AddSwagger(services);
        AddRateLimiting(services);

        return services;
    }

    // --- Options Pattern: cấu hình JWT từ appsettings ---
    private static void AddAuthentication(IServiceCollection services, IConfiguration config)
    {
        var secretKey = config["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(secretKey) || secretKey.Length < 32)
        {
            throw new InvalidOperationException("Jwt:SecretKey is not configured or is shorter than 32 characters.");
        }
        services
            .AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(config["Jwt:SecretKey"]!)),
                    ValidateIssuer   = true,
                    ValidIssuer      = config["Jwt:Issuer"],
                    ValidateAudience = true,
                    ValidAudience    = config["Jwt:Audience"],
                    ValidateLifetime = true,
                    ClockSkew        = TimeSpan.Zero  // Không cho phép token "hết hạn nhưng vẫn dùng được"
                };
            });
    }

    private static void AddAuthorization(IServiceCollection services)
    {
        services.AddAuthorization(options =>
        {
            // Predefined policies — Policy-based Authorization Pattern
            options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
            options.AddPolicy("StaffOrAdmin", policy => policy.RequireRole("Admin", "Staff"));
        });
    }

    private static void AddCors(IServiceCollection services, IConfiguration config)
    {
        var allowedOrigins = config.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:5173"];

        services.AddCors(options =>
        {
            options.AddPolicy("DefaultCorsPolicy", policy =>
                policy.WithOrigins(allowedOrigins)
                      .AllowAnyHeader()
                      .AllowAnyMethod()
                      .AllowCredentials());
        });
    }

    private static void AddRateLimiting(IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            
            options.AddPolicy("AuthRateLimit", httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 50,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    }));
        });
    }

    // --- Builder Pattern: cấu hình Swagger từng bước ---
    private static void AddSwagger(IServiceCollection services)
    {
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo
            {
                Title       = "StockFlow API",
                Version     = "v1",
                Description = "Inventory & Order Management System — ASP.NET Core + Clean Architecture"
            });

            // Cho phép nhập JWT token vào Swagger UI
            var securityScheme = new OpenApiSecurityScheme
            {
                Name        = "Authorization",
                Description = "JWT Bearer token. Nhập: Bearer {token}",
                In          = ParameterLocation.Header,
                Type        = SecuritySchemeType.Http,
                Scheme      = "bearer",
                BearerFormat = "JWT"
            };
            options.AddSecurityDefinition("Bearer", securityScheme);

            var securityRequirement = new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                            { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                    },
                    Array.Empty<string>()
                }
            };
            options.AddSecurityRequirement(securityRequirement);
        });
    }

    // --- Middleware extensions ---
    public static WebApplication UseApiMiddleware(this WebApplication app)
    {
        // Chain of Responsibility: thứ tự middleware QUAN TRỌNG
        app.UseForwardedHeaders();                         // 0. Forwarded headers từ Proxy/Gateway
        app.UseMiddleware<ExceptionHandlingMiddleware>();  // 1. Bắt lỗi trước
        app.UseSerilogRequestLogging();                   // 2. Log request
        app.UseCors("DefaultCorsPolicy");                 // 3. CORS headers
        app.UseRateLimiter();                             // 3.5. Rate Limiting
        app.UseHttpsRedirection();                        // 4. Redirect HTTP→HTTPS
        app.UseAuthentication();                          // 5. Xác thực (ai đang gọi?)
        app.UseAuthorization();                           // 6. Phân quyền (được làm gì?)
        return app;
    }

    public static WebApplication UseSwaggerWithUI(this WebApplication app)
    {
        app.UseSwagger();
        app.UseSwaggerUI(options =>
        {
            options.SwaggerEndpoint("/swagger/v1/swagger.json", "StockFlow API v1");
            options.RoutePrefix = "swagger";
            options.DisplayRequestDuration();
        });
        return app;
    }
}
