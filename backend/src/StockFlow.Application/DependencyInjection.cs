using System.Reflection;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace StockFlow.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = Assembly.GetExecutingAssembly();

        // AutoMapper — Mapper Pattern
        services.AddAutoMapper(cfg => cfg.AddMaps(assembly));

        // FluentValidation — tự động scan toàn bộ Validator trong assembly
        services.AddValidatorsFromAssembly(assembly);

        // Đăng ký Services
        services.AddScoped<Features.Categories.Services.ICategoryService, Features.Categories.Services.CategoryService>();
        services.AddScoped<Features.Products.Services.IProductService, Features.Products.Services.ProductService>();
        services.AddScoped<Features.Suppliers.Services.ISupplierService, Features.Suppliers.Services.SupplierService>();
        services.AddScoped<Features.PurchaseOrders.Services.IPurchaseOrderService, Features.PurchaseOrders.Services.PurchaseOrderService>();

        return services;
    }
}
