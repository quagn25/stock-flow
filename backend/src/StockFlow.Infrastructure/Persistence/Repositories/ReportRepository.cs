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

    private static DateTime NormalizeToDateUpperBound(DateTime toDate)
        => toDate.TimeOfDay == TimeSpan.Zero ? toDate.Date.AddDays(1) : toDate;

    public async Task<IEnumerable<RevenueDataPoint>> GetRevenueDataPointsAsync(
        ReportDateRangeQuery query, CancellationToken ct = default)
    {
        var ordersQuery = _context.Orders.AsNoTracking()
            .Where(o => o.Status == OrderStatus.Completed);

        if (query.FromDate.HasValue)
            ordersQuery = ordersQuery.Where(o => o.CreatedAt >= query.FromDate.Value);
        if (query.ToDate.HasValue)
        {
            var upper = NormalizeToDateUpperBound(query.ToDate.Value);
            ordersQuery = query.ToDate.Value.TimeOfDay == TimeSpan.Zero
                ? ordersQuery.Where(o => o.CreatedAt < upper)
                : ordersQuery.Where(o => o.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            query = to.Value.TimeOfDay == TimeSpan.Zero
                ? query.Where(o => o.CreatedAt < upper)
                : query.Where(o => o.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            orderItemsQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? orderItemsQuery.Where(oi => oi.Order.CreatedAt < upper)
                : orderItemsQuery.Where(oi => oi.Order.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            poQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? poQuery.Where(po => po.CreatedAt < upper)
                : poQuery.Where(po => po.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            poQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? poQuery.Where(po => po.CreatedAt < upper)
                : poQuery.Where(po => po.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            paymentQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? paymentQuery.Where(p => p.CreatedAt < upper)
                : paymentQuery.Where(p => p.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            paymentQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? paymentQuery.Where(p => p.CreatedAt < upper)
                : paymentQuery.Where(p => p.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            ordersQuery = to.Value.TimeOfDay == TimeSpan.Zero
                ? ordersQuery.Where(o => o.CreatedAt < upper)
                : ordersQuery.Where(o => o.CreatedAt <= upper);
        }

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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            query = to.Value.TimeOfDay == TimeSpan.Zero
                ? query.Where(c => c.CreatedAt < upper)
                : query.Where(c => c.CreatedAt <= upper);
        }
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
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            query = to.Value.TimeOfDay == TimeSpan.Zero
                ? query.Where(o => o.CreatedAt < upper)
                : query.Where(o => o.CreatedAt <= upper);
        }
        return await query.CountAsync(ct);
    }

    public async Task<MonthlyXntComboDto> GetMonthlyXntComboAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var startMonth = new DateTime(now.Year, now.Month, 1).AddMonths(-11);

        var poData = await _context.PurchaseOrders.AsNoTracking()
            .Where(po => po.Status == PurchaseOrderStatus.Received && po.CreatedAt >= startMonth)
            .Select(po => new { po.CreatedAt, po.TotalAmount })
            .ToListAsync(ct);

        var orderData = await _context.Orders.AsNoTracking()
            .Where(o => o.Status == OrderStatus.Completed && o.CreatedAt >= startMonth)
            .Select(o => new
            {
                o.CreatedAt,
                o.TotalAmount,
                Cogs = o.OrderItems.Sum(oi => (decimal)oi.Quantity * (oi.UnitCost > 0 ? oi.UnitCost : (oi.Product != null ? oi.Product.CostPrice : 0)))
            })
            .ToListAsync(ct);

        var dataPoints = new List<MonthlyXntDataPoint>();
        for (int i = 0; i < 12; i++)
        {
            var m = startMonth.AddMonths(i);
            var nextM = m.AddMonths(1);
            var monthLabel = $"T{m.Month:D2}/{m:yy}";

            var inV = poData.Where(p => p.CreatedAt >= m && p.CreatedAt < nextM).Sum(p => p.TotalAmount);
            var outV = orderData.Where(o => o.CreatedAt >= m && o.CreatedAt < nextM).Sum(o => o.TotalAmount);
            var cogs = orderData.Where(o => o.CreatedAt >= m && o.CreatedAt < nextM).Sum(o => o.Cogs);
            var profit = outV - cogs;

            dataPoints.Add(new MonthlyXntDataPoint
            {
                Month = monthLabel,
                InflowValue = inV,
                OutflowValue = outV,
                GrossProfit = profit
            });
        }

        return new MonthlyXntComboDto
        {
            TotalInflow12Months = dataPoints.Sum(x => x.InflowValue),
            TotalOutflow12Months = dataPoints.Sum(x => x.OutflowValue),
            TotalGrossProfit12Months = dataPoints.Sum(x => x.GrossProfit),
            DataPoints = dataPoints
        };
    }

    public async Task<CategoryDistributionDto> GetCategoryDistributionAsync(CancellationToken ct = default)
    {
        var items = await _context.Inventories.AsNoTracking()
            .Include(i => i.Product)
                .ThenInclude(p => p.Category)
            .Where(i => i.Product != null && i.Product.IsActive)
            .GroupBy(i => new
            {
                CategoryId = i.Product.CategoryId,
                CategoryName = i.Product.Category != null ? i.Product.Category.Name : "Khác"
            })
            .Select(g => new CategoryDistributionItem
            {
                CategoryId = g.Key.CategoryId,
                CategoryName = g.Key.CategoryName,
                TotalQuantity = g.Sum(x => x.Quantity),
                TotalValue = g.Sum(x => (decimal)x.Quantity * x.Product.CostPrice)
            })
            .OrderByDescending(x => x.TotalValue)
            .ToListAsync(ct);

        var grandTotalValue = items.Sum(x => x.TotalValue);
        var grandTotalQty = items.Sum(x => x.TotalQuantity);

        foreach (var item in items)
        {
            item.Percentage = grandTotalValue > 0 ? Math.Round((double)(item.TotalValue / grandTotalValue * 100), 1) : 0;
        }

        return new CategoryDistributionDto
        {
            GrandTotalValue = grandTotalValue,
            GrandTotalQuantity = grandTotalQty,
            Items = items
        };
    }

    public async Task<IEnumerable<RecentTransactionItem>> GetRecentTransactionsAsync(int limit = 6, CancellationToken ct = default)
    {
        var recentPOs = await _context.PurchaseOrders.AsNoTracking()
            .Include(po => po.Supplier)
            .Include(po => po.PurchaseOrderItems)
            .OrderByDescending(po => po.CreatedAt)
            .Take(limit)
            .Select(po => new RecentTransactionItem
            {
                Id = po.Id.ToString(),
                Code = po.POCode,
                Type = "in",
                PartnerName = po.Supplier != null ? po.Supplier.Name : "Nhà cung cấp",
                ItemCount = po.PurchaseOrderItems.Count,
                TotalAmount = po.TotalAmount,
                CreatedAt = po.CreatedAt
            })
            .ToListAsync(ct);

        var recentOrders = await _context.Orders.AsNoTracking()
            .Include(o => o.OrderItems)
            .OrderByDescending(o => o.CreatedAt)
            .Take(limit)
            .Select(o => new RecentTransactionItem
            {
                Id = o.Id.ToString(),
                Code = o.OrderCode,
                Type = "out",
                PartnerName = !string.IsNullOrWhiteSpace(o.RecipientName) ? o.RecipientName : "Khách hàng",
                ItemCount = o.OrderItems.Count,
                TotalAmount = o.TotalAmount,
                CreatedAt = o.CreatedAt
            })
            .ToListAsync(ct);

        return recentPOs.Concat(recentOrders)
            .OrderByDescending(x => x.CreatedAt)
            .Take(limit)
            .ToList();
    }

    public async Task<(decimal InflowValue, int InflowQty, int InflowCount)> GetPeriodInflowStatsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var query = _context.PurchaseOrders.AsNoTracking()
            .Include(po => po.PurchaseOrderItems)
            .Where(po => po.Status == PurchaseOrderStatus.Received);

        if (from.HasValue) query = query.Where(po => po.CreatedAt >= from.Value);
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            query = to.Value.TimeOfDay == TimeSpan.Zero
                ? query.Where(po => po.CreatedAt < upper)
                : query.Where(po => po.CreatedAt <= upper);
        }

        var list = await query.ToListAsync(ct);
        var val = list.Sum(x => x.TotalAmount);
        var qty = list.SelectMany(x => x.PurchaseOrderItems).Sum(i => i.Quantity);
        var count = list.Count;

        return (val, qty, count);
    }

    public async Task<(decimal OutflowValue, int OutflowQty, int OutflowCount, decimal GrossProfit)> GetPeriodOutflowStatsAsync(
        DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var query = _context.Orders.AsNoTracking()
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
            .Where(o => o.Status == OrderStatus.Completed);

        if (from.HasValue) query = query.Where(o => o.CreatedAt >= from.Value);
        if (to.HasValue)
        {
            var upper = NormalizeToDateUpperBound(to.Value);
            query = to.Value.TimeOfDay == TimeSpan.Zero
                ? query.Where(o => o.CreatedAt < upper)
                : query.Where(o => o.CreatedAt <= upper);
        }

        var list = await query.ToListAsync(ct);
        var val = list.Sum(x => x.TotalAmount);
        var qty = list.SelectMany(x => x.OrderItems).Sum(oi => oi.Quantity);
        var count = list.Count;
        var cogs = list.SelectMany(x => x.OrderItems)
            .Sum(oi => (decimal)oi.Quantity * (oi.UnitCost > 0 ? oi.UnitCost : (oi.Product != null ? oi.Product.CostPrice : 0)));
        var profit = val - cogs;

        return (val, qty, count, profit);
    }

    public async Task<(decimal TotalValue, int TotalQty, int TotalProducts, int SafeProducts, int LowProducts, int ZeroProducts)> GetCurrentInventoryValueStatsAsync(CancellationToken ct = default)
    {
        var raw = await _context.Inventories.AsNoTracking()
            .Include(i => i.Product)
            .Where(i => i.Product != null && i.Product.IsActive)
            .Select(i => new { i.Quantity, i.MinimumStock, i.Product.CostPrice })
            .ToListAsync(ct);

        var totalVal = raw.Sum(x => (decimal)Math.Max(0, x.Quantity) * x.CostPrice);
        var totalQty = raw.Sum(x => Math.Max(0, x.Quantity));
        var totalProds = raw.Count;
        var safe = raw.Count(x => x.Quantity > x.MinimumStock);
        var low = raw.Count(x => x.Quantity <= x.MinimumStock && x.Quantity > 0);
        var zero = raw.Count(x => x.Quantity <= 0);

        return (totalVal, totalQty, totalProds, safe, low, zero);
    }

    public async Task<XntSummaryReportDto> GetXntSummaryReportAsync(
        DateTime fromDate, DateTime toDate, int? categoryId = null, string? searchTerm = null, CancellationToken ct = default)
    {
        var isMidnightUpper = toDate.TimeOfDay == TimeSpan.Zero;
        var toEnd = NormalizeToDateUpperBound(toDate);

        var prodQuery = _context.Products.AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Inventory)
            .Where(p => p.IsActive || _context.InventoryTransactions.Any(t =>
                t.ProductId == p.Id && t.CreatedAt >= fromDate &&
                (isMidnightUpper ? t.CreatedAt < toEnd : t.CreatedAt <= toEnd)));

        if (categoryId.HasValue && categoryId.Value > 0)
        {
            prodQuery = prodQuery.Where(p => p.CategoryId == categoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLower();
            prodQuery = prodQuery.Where(p => p.Name.ToLower().Contains(term) || p.SKU.ToLower().Contains(term));
        }

        var products = await prodQuery.ToListAsync(ct);
        var productIds = products.Select(p => p.Id).ToList();

        var txQuery = _context.InventoryTransactions.AsNoTracking()
            .Where(t => productIds.Contains(t.ProductId) && t.CreatedAt >= fromDate);

        var allTransactions = await txQuery.ToListAsync(ct);
        var txLookup = allTransactions.ToLookup(t => t.ProductId);

        var completedOrderSales = await _context.OrderItems.AsNoTracking()
            .Where(oi => productIds.Contains(oi.ProductId) &&
                         oi.Order.Status == OrderStatus.Completed &&
                         oi.Order.CreatedAt >= fromDate &&
                         (isMidnightUpper ? oi.Order.CreatedAt < toEnd : oi.Order.CreatedAt <= toEnd))
            .GroupBy(oi => oi.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                Revenue = g.Sum(x => x.SubTotal),
                Cost = g.Sum(x => x.Quantity * x.UnitCost),
                Qty = g.Sum(x => x.Quantity)
            })
            .ToDictionaryAsync(x => x.ProductId, ct);

        var items = new List<XntReportItemDto>();

        foreach (var p in products)
        {
            var pTxs = txLookup[p.Id].ToList();

            var postPeriodChange = pTxs.Where(t => isMidnightUpper ? t.CreatedAt >= toEnd : t.CreatedAt > toEnd).Sum(t => t.QuantityChange);
            var currentStock = p.Inventory != null ? p.Inventory.Quantity : 0;
            var endingQty = Math.Max(0, currentStock - postPeriodChange);

            var inPeriodTxs = pTxs.Where(t => isMidnightUpper ? t.CreatedAt < toEnd : t.CreatedAt <= toEnd).ToList();
            var inflowQty = inPeriodTxs.Where(t => t.QuantityChange > 0).Sum(t => t.QuantityChange);
            var outflowQty = Math.Abs(inPeriodTxs.Where(t => t.QuantityChange < 0).Sum(t => t.QuantityChange));

            var beginningQty = endingQty - inflowQty + outflowQty;
            if (beginningQty < 0) beginningQty = 0;

            var cost = p.CostPrice;
            var selling = p.SellingPrice;

            var begVal = (decimal)beginningQty * cost;
            var inVal = (decimal)inflowQty * cost;
            var outCostVal = (decimal)outflowQty * cost;
            var endVal = (decimal)endingQty * cost;

            decimal outRevenue = 0;
            decimal salesCogs = outCostVal;
            if (completedOrderSales.TryGetValue(p.Id, out var salesInfo) && salesInfo.Revenue > 0)
            {
                outRevenue = salesInfo.Revenue;
                salesCogs = salesInfo.Cost > 0 ? salesInfo.Cost : (decimal)salesInfo.Qty * cost;
            }
            else if (outflowQty > 0)
            {
                salesCogs = 0;
            }

            var grossProfit = outRevenue - salesCogs;
            var margin = outRevenue > 0 ? (double)(grossProfit / outRevenue * 100) : 0;

            items.Add(new XntReportItemDto
            {
                ProductId = p.Id,
                ProductCode = p.SKU,
                ProductName = p.Name,
                CategoryName = p.Category != null ? p.Category.Name : "Khác",
                Unit = !string.IsNullOrWhiteSpace(p.Unit) ? p.Unit : "Kg",
                CostPrice = cost,
                SellingPrice = selling,
                BeginningQuantity = beginningQty,
                BeginningValue = begVal,
                InflowQuantity = inflowQty,
                InflowValue = inVal,
                OutflowQuantity = outflowQty,
                OutflowValue = outCostVal,
                OutflowRevenue = outRevenue,
                EndingQuantity = endingQty,
                EndingValue = endVal,
                GrossProfit = grossProfit,
                GrossProfitMargin = Math.Round(margin, 1)
            });
        }

        var report = new XntSummaryReportDto
        {
            FromDate = fromDate,
            ToDate = toDate,
            TotalProducts = items.Count,
            TotalBeginningQuantity = items.Sum(x => x.BeginningQuantity),
            TotalBeginningValue = items.Sum(x => x.BeginningValue),
            TotalInflowQuantity = items.Sum(x => x.InflowQuantity),
            TotalInflowValue = items.Sum(x => x.InflowValue),
            TotalOutflowQuantity = items.Sum(x => x.OutflowQuantity),
            TotalOutflowValue = items.Sum(x => x.OutflowValue),
            TotalOutflowRevenue = items.Sum(x => x.OutflowRevenue),
            TotalEndingQuantity = items.Sum(x => x.EndingQuantity),
            TotalEndingValue = items.Sum(x => x.EndingValue),
            TotalGrossProfit = items.Sum(x => x.GrossProfit),
            Items = items.OrderBy(x => x.ProductName).ToList()
        };

        report.AverageProfitMargin = report.TotalOutflowRevenue > 0
            ? Math.Round((double)(report.TotalGrossProfit / report.TotalOutflowRevenue * 100), 1)
            : 0;

        return report;
    }
}
