using Microsoft.EntityFrameworkCore;

using Serilog;

using StockFlow.API.Extensions;
using StockFlow.Application;
using StockFlow.Infrastructure;
using StockFlow.Infrastructure.Persistence;
using StockFlow.Infrastructure.Persistence.Seed;

using static StockFlow.Infrastructure.Persistence.Seed.ProductSeeder;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting StockFlow API...");

    var builder = WebApplication.CreateBuilder(args);

    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);
    if (builder.Environment.IsDevelopment())
    {
        builder.Configuration.AddUserSecrets<Program>(optional: true);
    }

    builder.Host.UseSerilog((context, services, loggerConfig) =>
        loggerConfig
            .ReadFrom.Configuration(context.Configuration)
            .ReadFrom.Services(services)
            .Enrich.FromLogContext());

    builder.Services.Configure<StockFlow.Application.Features.Payments.Providers.PaymentGatewayOptions>(
        builder.Configuration.GetSection("PaymentGateways"));

    if (builder.Environment.IsProduction())
    {
        static bool IsPlaceholderOrEmpty(string? value) =>
            string.IsNullOrWhiteSpace(value) ||
            value.StartsWith("TEST_", StringComparison.OrdinalIgnoreCase) ||
            value.StartsWith("YOUR_", StringComparison.OrdinalIgnoreCase) ||
            value.StartsWith("replace_with_", StringComparison.OrdinalIgnoreCase) ||
            value.Contains("change_me", StringComparison.OrdinalIgnoreCase);

        var jwtSecret = builder.Configuration["Jwt:SecretKey"];
        var vnpSecret = builder.Configuration["PaymentGateways:VnPayHashSecret"];
        var momoSecret = builder.Configuration["PaymentGateways:MoMoSecretKey"];
        var momoAccessKey = builder.Configuration["PaymentGateways:MoMoAccessKey"];
        var dbConn = builder.Configuration.GetConnectionString("DefaultConnection");

        if (IsPlaceholderOrEmpty(jwtSecret) || jwtSecret!.Length < 32)
        {
            throw new InvalidOperationException("Jwt:SecretKey must be securely configured (>= 32 chars, no placeholder) in Production.");
        }
        if (IsPlaceholderOrEmpty(vnpSecret) || IsPlaceholderOrEmpty(momoSecret) || IsPlaceholderOrEmpty(momoAccessKey))
        {
            throw new InvalidOperationException("PaymentGateways secrets must be securely configured (no placeholder) in Production.");
        }
        if (IsPlaceholderOrEmpty(dbConn))
        {
            throw new InvalidOperationException("ConnectionStrings:DefaultConnection must be securely configured in Production.");
        }
        if (string.Equals(builder.Configuration["AllowedHosts"]?.Trim(), "*", StringComparison.Ordinal))
        {
            Log.Warning("AllowedHosts đang là '*' trong Production — khuyến nghị giới hạn danh sách domain cụ thể qua biến môi trường ALLOWED_HOSTS.");
        }
        if (string.IsNullOrWhiteSpace(builder.Configuration.GetConnectionString("Redis")))
        {
            Log.Warning("Chưa cấu hình ConnectionStrings:Redis — rate limiting đang chạy in-memory (chỉ phù hợp khi chạy 1 instance).");
        }
    }

    builder.Services
        .AddApplication()                                    // Application layer
        .AddInfrastructure(builder.Configuration)            // Infrastructure layer
        .AddApiServices(builder.Configuration);              // API layer

    var app = builder.Build();

    using (var scope = app.Services.CreateScope())
    {
        var isSeedMode = args.Contains("--seed");
        var isMigrateMode = args.Contains("--migrate");
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (isSeedMode || isMigrateMode)
        {
            Log.Information(">>> [Migrate Mode] Đang kiểm tra và áp dụng Migrations mới nhất...");
            await dbContext.Database.MigrateAsync();
        }

        var roleManager = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Identity.RoleManager<StockFlow.Infrastructure.Identity.Role>>();
        await RoleSeeder.SeedRolesAsync(roleManager);

        var userManager = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Identity.UserManager<StockFlow.Infrastructure.Identity.User>>();
        var seedAdminEmail = builder.Configuration["Seed:AdminEmail"] ?? "admin@stockflow.vn";
        var seedAdminPassword = builder.Configuration["Seed:AdminPassword"];
        var seedCustomerEmail = builder.Configuration["Seed:CustomerEmail"] ?? "khachhang@stockflow.vn";
        var seedCustomerPassword = builder.Configuration["Seed:CustomerPassword"];

        if (await RoleSeeder.SeedAdminUserAsync(userManager, seedAdminPassword, seedAdminEmail))
        {
            Log.Information("Đã khởi tạo tài khoản Admin mặc định ({Email}).", seedAdminEmail);
        }
        else if (string.IsNullOrWhiteSpace(seedAdminPassword) && await userManager.FindByEmailAsync(seedAdminEmail) == null)
        {
            Log.Warning("Chưa cấu hình Seed:AdminPassword — bỏ qua việc tự động tạo tài khoản Admin mặc định.");
        }

        if (isSeedMode)
        {
            Log.Information(">>> [Seed Mode] Đang nạp dữ liệu mẫu Siêu thị mini (30 sản phẩm, lô FEFO, 50 đơn hàng)...");
            await ProductSeeder.SeedProductsAsync(dbContext, seedAdminPassword, seedCustomerPassword, seedAdminEmail, seedCustomerEmail);
            Log.Information(">>> [Seed Mode] Hoàn tất nạp dữ liệu vào Database!");
        }
    }

    if (app.Environment.IsDevelopment())
        app.UseSwaggerWithUI();

    app.UseApiMiddleware();
    app.MapGet("/health/live", () => Results.Ok(new { status = "alive" })).AllowAnonymous();
    app.MapGet("/health", async (AppDbContext db, CancellationToken ct) =>
    {
        var canConnect = await db.Database.CanConnectAsync(ct);
        return canConnect
            ? Results.Ok(new { status = "healthy" })
            : Results.Json(new { status = "unhealthy" }, statusCode: StatusCodes.Status503ServiceUnavailable);
    }).AllowAnonymous();
    app.MapControllers();

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly.");
}
finally
{
    Log.CloseAndFlush();
}

public partial class Program { }
