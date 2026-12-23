// Facade Pattern: Ẩn toàn bộ sự phức tạp của Infrastructure wiring.
// Program.cs chỉ cần gọi một dòng: services.AddInfrastructure(configuration)

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        AddDatabase(services, configuration);
        AddIdentity(services);
        AddServices(services);

        return services;
    }

    private static void AddDatabase(IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("'DefaultConnection' not found in configuration.");

        services.AddDbContext<AppDbContext>(options =>
            options.UseMySql(
                    connectionString,
                    new MySqlServerVersion(new Version(8, 0, 31)))
                .UseSnakeCaseNamingConvention());

        services.AddScoped<IUnitOfWork>(sp =>
            sp.GetRequiredService<AppDbContext>());
    }

    private static void AddIdentity(IServiceCollection services)
    {
        services.AddIdentityCore<User>(options =>
        {
            options.Password.RequireDigit = true;
            options.Password.RequiredLength = 8;
            options.Password.RequireUppercase = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireNonAlphanumeric = true;

            // Email phải unique
            options.User.RequireUniqueEmail = true;

            // Lockout sau 5 lần sai
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        })
        .AddRoles<Role>()
        .AddEntityFrameworkStores<AppDbContext>()
        .AddDefaultTokenProviders();
    }

    private static void AddServices(IServiceCollection services)
    {
        // Scoped: mỗi request HTTP có một instance riêng
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IIdentityService, IdentityService>();
        services.AddScoped<Application.Features.Admin.Services.IAdminUserService, AdminUserService>();
        services.AddScoped<IRefreshTokenService, RefreshTokenService>();
        services.AddScoped<IGoogleAuthService, GoogleAuthService>();
        services.AddHttpClient<Application.Abstractions.Common.IEmailService, Services.EmailService>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(15);
        });
        services.AddScoped(typeof(IRepository<,>), typeof(StockFlow.Infrastructure.Persistence.Repositories.Repository<,>));
        services.AddScoped<Application.Features.Products.Repositories.IProductRepository, Persistence.Repositories.ProductRepository>();
        services.AddScoped<Application.Features.Categories.Repositories.ICategoryRepository, Persistence.Repositories.CategoryRepository>();
        services.AddScoped<Application.Features.PurchaseOrders.Repositories.IPurchaseOrderRepository, Persistence.Repositories.PurchaseOrderRepository>();
        services.AddScoped<Application.Features.Customers.Repositories.ICustomerRepository, Persistence.Repositories.CustomerRepository>();
        services.AddScoped<Application.Features.Orders.Repositories.IOrderRepository, Persistence.Repositories.OrderRepository>();
        services.AddScoped<Application.Features.Payments.Repositories.IPaymentRepository, Persistence.Repositories.PaymentRepository>();
        services.AddScoped<Application.Features.Inventory.IInventoryRepository, Persistence.Repositories.InventoryRepository>();
        services.AddScoped<Application.Features.Reports.Repositories.IReportRepository, Persistence.Repositories.ReportRepository>();
        services.AddScoped<Application.Features.Notifications.Repositories.INotificationRepository, Persistence.Repositories.NotificationRepository>();
        services.AddScoped<Application.Features.Reviews.Repositories.IProductReviewRepository, Persistence.Repositories.ProductReviewRepository>();
    }
}
