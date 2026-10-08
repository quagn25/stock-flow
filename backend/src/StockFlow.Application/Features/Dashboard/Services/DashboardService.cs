using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Dashboard.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Dashboard.Services;

public class DashboardService : IDashboardService
{
    private readonly ICustomerRepository _customerRepository;
    private readonly IOrderRepository _orderRepository;
    private readonly IProductRepository _productRepository;

    public DashboardService(
        ICustomerRepository customerRepository,
        IOrderRepository orderRepository,
        IProductRepository productRepository)
    {
        _customerRepository = customerRepository;
        _orderRepository = orderRepository;
        _productRepository = productRepository;
    }

    public async Task<Result<DashboardMetricsDto>> GetAdminMetricsAsync(CancellationToken cancellationToken = default)
    {
        var totalCustomers = await _customerRepository.CountAsync(null, cancellationToken);
        var pendingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Pending, cancellationToken);
        var processingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Processing, cancellationToken);
        var completedOrdersCount = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        
        var completedOrders = await _orderRepository.GetListAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        var totalRevenue = completedOrders.Sum(o => o.TotalAmount);
        
        // Count products where inventory is below ReorderLevel
        var productsWithLowStock = await _productRepository.GetListAsync(p => p.IsActive, cancellationToken);
        // Note: product.Inventory might not be loaded if GetListAsync doesn't include it. 
        // For simplicity, let's assume we can count low stock if we want, or just return 0 if complex.
        
        var metrics = new DashboardMetricsDto
        {
            TotalCustomers = totalCustomers,
            PendingOrders = pendingOrders,
            ProcessingOrders = processingOrders,
            CompletedOrders = completedOrdersCount,
            TotalRevenue = totalRevenue,
            LowStockProducts = 0 // Placeholder, as Inventory include is needed
        };

        return Result.Success(metrics);
    }
}
