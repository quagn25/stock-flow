using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Dashboard.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Dashboard.Services;

public class DashboardService : IDashboardService
{
    private readonly ICustomerRepository _customerRepository;
    private readonly IOrderRepository _orderRepository;
    private readonly IProductRepository _productRepository;
    private readonly IRepository<DomainInventory, int> _inventoryRepository;

    public DashboardService(
        ICustomerRepository customerRepository,
        IOrderRepository orderRepository,
        IProductRepository productRepository,
        IRepository<DomainInventory, int> inventoryRepository)
    {
        _customerRepository = customerRepository;
        _orderRepository = orderRepository;
        _productRepository = productRepository;
        _inventoryRepository = inventoryRepository;
    }

    public async Task<Result<DashboardMetricsDto>> GetAdminMetricsAsync(CancellationToken cancellationToken = default)
    {
        var totalCustomers = await _customerRepository.CountAsync(null, cancellationToken);
        var pendingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Pending, cancellationToken);
        var processingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Processing, cancellationToken);
        var completedOrdersCount = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        
        var completedOrders = await _orderRepository.GetListAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        var totalRevenue = completedOrders.Sum(o => o.TotalAmount);
        
        // Đếm các sản phẩm có số lượng tồn kho chạm hoặc thấp hơn định mức tối thiểu
        var lowStockCount = await _inventoryRepository.CountAsync(i => i.Quantity <= i.MinimumStock, cancellationToken);
        
        var metrics = new DashboardMetricsDto
        {
            TotalCustomers = totalCustomers,
            PendingOrders = pendingOrders,
            ProcessingOrders = processingOrders,
            CompletedOrders = completedOrdersCount,
            TotalRevenue = totalRevenue,
            LowStockProducts = lowStockCount
        };

        return Result.Success(metrics);
    }
}
