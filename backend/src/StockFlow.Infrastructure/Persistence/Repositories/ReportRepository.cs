using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Application.Features.Reports.Repositories;
using StockFlow.Application.Features.Reports.Strategies;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class ReportRepository : IReportRepository
{
    private readonly AppDbContext _context;

    public ReportRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<RevenueDataPoint>> GetRevenueDataPointsAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var ordersQuery = _context.Orders.AsNoTracking()
            .Where(o => o.Status == OrderStatus.Completed);

        if (query.FromDate.HasValue)
            ordersQuery = ordersQuery.Where(o => o.CreatedAt >= query.FromDate.Value);
        if (query.ToDate.HasValue)
            ordersQuery = ordersQuery.Where(o => o.CreatedAt <= query.ToDate.Value);

        var rawList = await ordersQuery
            .Select(o => new { o.CreatedAt, o.TotalAmount })
            .ToListAsync(ct);

        var strategy = GroupingStrategyFactory.Create(query.GroupBy);

        var dataPoints = rawList
            .GroupBy(x => strategy.FormatPeriodKey(x.CreatedAt))
            .OrderBy(g => g.Key)
            .Select(g => new RevenueDataPoint
            {
                Period = g.Key,
                Revenue = g.Sum(x => x.TotalAmount),
                OrderCount = g.Count()
            })
            .ToList();

        return dataPoints;
    }

    public async Task<IEnumerable<(OrderStatus Status, int Count)>> GetOrderStatusCountsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var query = _context.Orders.AsNoTracking();
        if (from.HasValue) query = query.Where(o => o.CreatedAt >= from.Value);
        if (to.HasValue) query = query.Where(o => o.CreatedAt <= to.Value);

        var result = await query
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        return result.Select(r => (r.Status, r.Count));
    }

    public async Task<IEnumerable<TopProductItem>> GetTopProductsAsync(
        DateTime? from, DateTime? to, int top, CancellationToken ct = default)
    {
        var orderItemsQuery = _context.OrderItems.AsNoTracking()
            .Where(oi => oi.Order.Status == OrderStatus.Completed);

        if (from.HasValue) orderItemsQuery = orderItemsQuery.Where(oi => oi.Order.CreatedAt >= from.Value);
        if (to.HasValue) orderItemsQuery = orderItemsQuery.Where(oi => oi.Order.CreatedAt <= to.Value);

        var topProducts = await orderItemsQuery
            .GroupBy(oi => new { oi.ProductId, oi.Product.Name, oi.Product.SKU })
            .Select(g => new TopProductItem
            {
                ProductId = g.Key.ProductId,
                ProductName = g.Key.Name,
                SKU = g.Key.SKU,
                TotalQuantitySold = g.Sum(x => x.Quantity),
                TotalRevenue = g.Sum(x => x.SubTotal),
                OrderCount = g.Select(x => x.OrderId).Distinct().Count()
            })
            .OrderByDescending(x => x.TotalQuantitySold)
            .Take(top)
            .ToListAsync(ct);

        return topProducts;
    }

    public async Task<IEnumerable<InventoryStatusItem>> GetInventoryStatusAsync(CancellationToken ct = default)
    {
        var items = await _context.Inventories.AsNoTracking()
            .Include(i => i.Product)
            .Where(i => i.Product.IsActive)
            .Select(i => new InventoryStatusItem
            {
                ProductId = i.ProductId,
                ProductName = i.Product.Name,
                SKU = i.Product.SKU,
                CurrentQuantity = i.Quantity,
                MinimumStock = i.MinimumStock,
                StockStatus = i.Quantity <= 0 ? "OutOfStock"
                            : i.Quantity <= i.MinimumStock ? "Low"
                            : "Healthy"
            })
            .OrderBy(i => i.CurrentQuantity)
            .ToListAsync(ct);

        return items;
    }

    public async Task<IEnumerable<PurchaseBySupplierItem>> GetPurchaseBySupplierAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var poQuery = _context.PurchaseOrders.AsNoTracking()
            .Where(po => po.Status != PurchaseOrderStatus.Cancelled);

        if (from.HasValue) poQuery = poQuery.Where(po => po.CreatedAt >= from.Value);
        if (to.HasValue) poQuery = poQuery.Where(po => po.CreatedAt <= to.Value);

        var bySupplier = await poQuery
            .GroupBy(po => new { po.SupplierId, po.Supplier.Name })
            .Select(g => new PurchaseBySupplierItem
            {
                SupplierId = g.Key.SupplierId,
                SupplierName = g.Key.Name,
                OrderCount = g.Count(),
                TotalAmount = g.Sum(x => x.TotalAmount)
            })
            .OrderByDescending(x => x.TotalAmount)
            .ToListAsync(ct);

        return bySupplier;
    }

    public async Task<(int Total, int Received, int Pending, decimal TotalAmount)> GetPurchaseSummaryCountsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var poQuery = _context.PurchaseOrders.AsNoTracking();

        if (from.HasValue) poQuery = poQuery.Where(po => po.CreatedAt >= from.Value);
        if (to.HasValue) poQuery = poQuery.Where(po => po.CreatedAt <= to.Value);

        var total = await poQuery.CountAsync(ct);
        var received = await poQuery.CountAsync(po => po.Status == PurchaseOrderStatus.Received, ct);
        var pending = await poQuery.CountAsync(po => po.Status == PurchaseOrderStatus.Draft || po.Status == PurchaseOrderStatus.Ordered, ct);
        var totalAmount = await poQuery.Where(po => po.Status != PurchaseOrderStatus.Cancelled)
            .SumAsync(po => (decimal?)po.TotalAmount, ct) ?? 0;

        return (total, received, pending, totalAmount);
    }

    public async Task<IEnumerable<PaymentMethodStat>> GetPaymentByMethodAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var paymentQuery = _context.Payments.AsNoTracking();
        if (from.HasValue) paymentQuery = paymentQuery.Where(p => p.CreatedAt >= from.Value);
        if (to.HasValue) paymentQuery = paymentQuery.Where(p => p.CreatedAt <= to.Value);

        var list = await paymentQuery
            .GroupBy(p => p.Method)
            .Select(g => new
            {
                Method = g.Key.ToString(),
                Count = g.Count(),
                Amount = g.Where(x => x.Status == PaymentStatus.Paid).Sum(x => x.Amount)
            })
            .ToListAsync(ct);

        var totalPaid = list.Sum(x => x.Amount);

        return list.Select(x => new PaymentMethodStat
        {
            Method = x.Method,
            Count = x.Count,
            Amount = x.Amount,
            Percentage = totalPaid > 0 ? Math.Round(x.Amount * 100 / totalPaid, 2) : 0
        });
    }

    public async Task<IEnumerable<PaymentStatusStat>> GetPaymentByStatusAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var paymentQuery = _context.Payments.AsNoTracking();
        if (from.HasValue) paymentQuery = paymentQuery.Where(p => p.CreatedAt >= from.Value);
        if (to.HasValue) paymentQuery = paymentQuery.Where(p => p.CreatedAt <= to.Value);

        var statusList = await paymentQuery
            .GroupBy(p => p.Status)
            .Select(g => new PaymentStatusStat
            {
                Status = g.Key.ToString(),
                Count = g.Count(),
                Amount = g.Sum(x => x.Amount)
            })
            .ToListAsync(ct);

        return statusList;
    }

    public async Task<IEnumerable<TopCustomerItem>> GetTopCustomersAsync(
        DateTime? from, DateTime? to, int top, CancellationToken ct = default)
    {
        var ordersQuery = _context.Orders.AsNoTracking()
            .Where(o => o.Status == OrderStatus.Completed);

        if (from.HasValue) ordersQuery = ordersQuery.Where(o => o.CreatedAt >= from.Value);
        if (to.HasValue) ordersQuery = ordersQuery.Where(o => o.CreatedAt <= to.Value);

        var topCustomers = await ordersQuery
            .GroupBy(o => new { o.CustomerId, o.Customer.FullName })
            .Select(g => new TopCustomerItem
            {
                CustomerId = g.Key.CustomerId,
                CustomerName = string.IsNullOrWhiteSpace(g.Key.FullName) ? $"Khách hàng #{g.Key.CustomerId}" : g.Key.FullName,
                OrderCount = g.Count(),
                TotalSpent = g.Sum(x => x.TotalAmount)
            })
            .OrderByDescending(x => x.TotalSpent)
            .Take(top)
            .ToListAsync(ct);

        return topCustomers;
    }

    public async Task<int> GetNewCustomersCountAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var query = _context.Customers.AsNoTracking();
        if (from.HasValue) query = query.Where(c => c.CreatedAt >= from.Value);
        if (to.HasValue) query = query.Where(c => c.CreatedAt <= to.Value);
        return await query.CountAsync(ct);
    }

    public async Task<int> GetTotalCustomersCountAsync(CancellationToken ct = default)
    {
        return await _context.Customers.AsNoTracking().CountAsync(ct);
    }

    public async Task<int> GetTotalCompletedOrdersCountAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var query = _context.Orders.AsNoTracking().Where(o => o.Status == OrderStatus.Completed);
        if (from.HasValue) query = query.Where(o => o.CreatedAt >= from.Value);
        if (to.HasValue) query = query.Where(o => o.CreatedAt <= to.Value);
        return await query.CountAsync(ct);
    }
}
