using System.Reflection;

using FluentValidation;

using Microsoft.Extensions.DependencyInjection;

using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Features.Auth.Services;
using StockFlow.Application.Features.Categories.Services;
using StockFlow.Application.Features.Customers.Services;
using StockFlow.Application.Features.Dashboard.Services;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Pos.Services;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Application.Features.PurchaseOrders.Services;
using StockFlow.Application.Features.Suppliers.Services;

namespace StockFlow.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = Assembly.GetExecutingAssembly();

        services.AddOptions();

        // AutoMapper — Mapper Pattern
        services.AddAutoMapper(cfg => cfg.AddMaps(assembly));

        // FluentValidation — tự động scan toàn bộ Validator trong assembly
        services.AddValidatorsFromAssembly(assembly);

        // MediatR — Domain Events & CQRS
        services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(assembly));

        // Đăng ký Services
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<ISupplierService, SupplierService>();
        services.AddScoped<IPurchaseOrderService, PurchaseOrderService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<IPosService, PosService>();
        services.AddScoped<StockFlow.Application.Features.Coupons.Services.ICouponService, StockFlow.Application.Features.Coupons.Services.CouponService>();
        services.AddScoped<IDashboardService, DashboardService>();
        services.AddScoped<StockFlow.Application.Features.Inventory.IInventoryService, StockFlow.Application.Features.Inventory.Services.InventoryService>();
        services.AddScoped<StockFlow.Application.Features.Inventory.Services.IInventoryBatchService, StockFlow.Application.Features.Inventory.Services.InventoryBatchService>();
        services.AddScoped<StockFlow.Application.Features.Payments.Services.IPaymentService, StockFlow.Application.Features.Payments.Services.PaymentService>();
        services.AddScoped<StockFlow.Application.Features.Payments.Providers.IPaymentGatewayProvider, StockFlow.Application.Features.Payments.Providers.VnPayPaymentProvider>();
        services.AddScoped<StockFlow.Application.Features.Payments.Providers.IPaymentGatewayProvider, StockFlow.Application.Features.Payments.Providers.MoMoPaymentProvider>();
        services.AddScoped<StockFlow.Application.Features.Payments.Providers.IPaymentProviderFactory, StockFlow.Application.Features.Payments.Providers.PaymentProviderFactory>();
        services.AddScoped<StockFlow.Application.Features.Reports.Services.IReportService, StockFlow.Application.Features.Reports.Services.ReportService>();
        services.AddScoped<StockFlow.Application.Features.Notifications.Services.INotificationService, StockFlow.Application.Features.Notifications.Services.NotificationService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<StockFlow.Application.Features.Reviews.Services.IProductReviewService, StockFlow.Application.Features.Reviews.Services.ProductReviewService>();
        services.AddScoped<StockFlow.Application.Features.Excel.Services.IExcelService, StockFlow.Application.Features.Excel.Services.ExcelService>();
        services.AddScoped<StockFlow.Application.Features.StoreSettings.Services.IStoreSettingService, StockFlow.Application.Features.StoreSettings.Services.StoreSettingService>();

        return services;
    }
}
