using Serilog;

using StockFlow.API.Extensions;
using StockFlow.Application;
using StockFlow.Infrastructure;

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

    builder.Services
        .AddApplication()                                    // Application layer
        .AddInfrastructure(builder.Configuration)            // Infrastructure layer
        .AddApiServices(builder.Configuration);              // API layer

    var app = builder.Build();

    using (var scope = app.Services.CreateScope())
    {
        var roleManager = scope.ServiceProvider.GetRequiredService<Microsoft.AspNetCore.Identity.RoleManager<StockFlow.Infrastructure.Identity.Role>>();

        await StockFlow.Infrastructure.Persistence.Seed.RoleSeeder.SeedRolesAsync(roleManager);
    }

    if (app.Environment.IsDevelopment())
        app.UseSwaggerWithUI();

    app.UseApiMiddleware();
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