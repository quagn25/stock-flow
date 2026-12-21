using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Dashboard.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reports.Repositories;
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
    private readonly IReportRepository _reportRepository;

    public DashboardService(
        ICustomerRepository customerRepository,
        IOrderRepository orderRepository,
        IProductRepository productRepository,
        IRepository<DomainInventory, int> inventoryRepository,
        IReportRepository reportRepository)
    {
        _customerRepository = customerRepository;
        _orderRepository = orderRepository;
        _productRepository = productRepository;
        _inventoryRepository = inventoryRepository;
        _reportRepository = reportRepository;
    }

    public async Task<Result<DashboardMetricsDto>> GetAdminMetricsAsync(string? period = null, CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        DateTime? fromDate = null;
        DateTime? toDate = null;

        switch (period?.ToLower())
        {
            case "quarter":
                var currentQuarter = (now.Month - 1) / 3 + 1;
                fromDate = new DateTime(now.Year, (currentQuarter - 1) * 3 + 1, 1, 0, 0, 0, DateTimeKind.Utc);
                toDate = now;
                break;
            case "year":
                fromDate = new DateTime(now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                toDate = now;
                break;
            case "all":
                fromDate = null;
                toDate = null;
                break;
            case "month":
            default:
                fromDate = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
                toDate = now;
                break;
        }

        var totalCustomers = await _customerRepository.CountAsync(null, cancellationToken);
        var pendingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Pending, cancellationToken);
        var processingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Processing, cancellationToken);
        var completedOrdersCount = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        
        var completedOrders = await _orderRepository.GetListAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        var totalRevenue = completedOrders.Sum(o => o.TotalAmount);
        
        var (totalInvValue, totalStockQty, totalProducts, safeProducts, lowProducts, zeroProducts) = 
            await _reportRepository.GetCurrentInventoryValueStatsAsync(cancellationToken);

        var (inflowVal, inflowQty, inflowCount) =
            await _reportRepository.GetPeriodInflowStatsAsync(fromDate, toDate, cancellationToken);

        var (outflowVal, outflowQty, outflowCount, grossProfit) =
            await _reportRepository.GetPeriodOutflowStatsAsync(fromDate, toDate, cancellationToken);

        var safeRatio = totalProducts > 0 
            ? Math.Round((double)safeProducts / totalProducts * 100, 1) 
            : 0;

        var profitMargin = outflowVal > 0 
            ? Math.Round((double)(grossProfit / outflowVal * 100), 1) 
            : 0;

        // Không bịa tăng trưởng giả (* 0.94m) khi chưa có snapshot tồn kho kỳ trước
        var previousInvValue = totalInvValue;

        var metrics = new DashboardMetricsDto
        {
            TotalCustomers = totalCustomers,
            PendingOrders = pendingOrders,
            ProcessingOrders = processingOrders,
            CompletedOrders = completedOrdersCount,
            TotalRevenue = totalRevenue,
            LowStockProducts = lowProducts + zeroProducts,

            CurrentInventoryValue = totalInvValue,
            PreviousInventoryValue = previousInvValue,
            TotalStockQuantity = totalStockQty,
            TotalProducts = totalProducts,
            SafeStockProducts = safeProducts,
            OutOfStockProducts = zeroProducts,
            SafeStockRatio = safeRatio,

            PeriodInflowValue = inflowVal,
            PeriodInflowQuantity = inflowQty,
            PeriodInflowCount = inflowCount,

            PeriodOutflowValue = outflowVal,
            PeriodOutflowQuantity = outflowQty,
            PeriodOutflowCount = outflowCount,

            PeriodGrossProfit = grossProfit,
            PeriodProfitMargin = profitMargin,
            PeriodDocumentCount = inflowCount + outflowCount
        };

        return Result.Success(metrics);
    }

    public async Task<Result<StaffDashboardSummaryDto>> GetStaffSummaryAsync(CancellationToken cancellationToken = default)
    {
        var todayUtc = DateTime.UtcNow.Date;
        var pendingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Pending, cancellationToken);
        var processingOrders = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Processing || o.Status == OrderStatus.Shipped, cancellationToken);
        var completedToday = await _orderRepository.CountAsync(o => o.Status == OrderStatus.Completed && o.CreatedAt >= todayUtc, cancellationToken);
        var lowStockProducts = await _inventoryRepository.CountAsync(i => i.Quantity <= i.MinimumStock, cancellationToken);

        return Result.Success(new StaffDashboardSummaryDto
        {
            PendingOrders = pendingOrders,
            ProcessingOrders = processingOrders,
            LowStockProducts = lowStockProducts,
            CompletedOrdersToday = completedToday
        });
    }
}
