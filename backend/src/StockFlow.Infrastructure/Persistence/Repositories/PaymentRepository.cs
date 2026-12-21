using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class PaymentRepository : Repository<Payment, long>, IPaymentRepository
{
    public PaymentRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<Payment?> GetByIdWithDetailsAsync(long id)
    {
        return await _dbSet
            .Include(p => p.Order)
                .ThenInclude(o => o.Customer)
            .Include(p => p.Events)
            .FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<Payment?> GetByOrderIdAsync(long orderId)
    {
        return await _dbSet
            .Include(p => p.Order)
                .ThenInclude(o => o.Customer)
            .Include(p => p.Events)
            .FirstOrDefaultAsync(p => p.OrderId == orderId);
    }

    public async Task<Payment?> GetByOrderCodeAsync(string orderCode)
    {
        return await _dbSet
            .Include(p => p.Order)
                .ThenInclude(o => o.Customer)
            .Include(p => p.Events)
            .FirstOrDefaultAsync(p => p.Order != null && p.Order.OrderCode == orderCode);
    }

    public async Task<Payment?> GetByTransactionCodeAsync(string transactionCode)
    {
        return await _dbSet
            .Include(p => p.Order)
                .ThenInclude(o => o.Customer)
            .Include(p => p.Events)
            .FirstOrDefaultAsync(p => p.TransactionCode == transactionCode);
    }

    public async Task<PagedList<Payment>> GetPagedPaymentsAsync(PaymentListQuery query)
    {
        var q = _dbSet
            .Include(p => p.Order)
                .ThenInclude(o => o.Customer)
            .AsQueryable();

        if (query.OrderId.HasValue)
        {
            q = q.Where(x => x.OrderId == query.OrderId.Value);
        }

        if (query.Status.HasValue)
        {
            q = q.Where(x => x.Status == query.Status.Value);
        }

        if (query.Method.HasValue)
        {
            q = q.Where(x => x.Method == query.Method.Value);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            q = q.Where(x => (x.TransactionCode != null && x.TransactionCode.Contains(search)) ||
                             (x.Order != null && x.Order.OrderCode.Contains(search)) ||
                             (x.Order != null && x.Order.Customer != null && x.Order.Customer.FullName.Contains(search)));
        }

        if (query.FromDate.HasValue)
        {
            q = q.Where(x => x.CreatedAt >= query.FromDate.Value);
        }

        if (query.ToDate.HasValue)
        {
            var upper = query.ToDate.Value.TimeOfDay == TimeSpan.Zero ? query.ToDate.Value.Date.AddDays(1) : query.ToDate.Value;
            q = query.ToDate.Value.TimeOfDay == TimeSpan.Zero
                ? q.Where(x => x.CreatedAt < upper)
                : q.Where(x => x.CreatedAt <= upper);
        }

        var isDesc = string.Equals(query.SortDirection, "desc", StringComparison.OrdinalIgnoreCase);

        q = query.SortBy?.ToLowerInvariant() switch
        {
            "amount" => isDesc ? q.OrderByDescending(x => x.Amount) : q.OrderBy(x => x.Amount),
            "status" => isDesc ? q.OrderByDescending(x => x.Status) : q.OrderBy(x => x.Status),
            "method" => isDesc ? q.OrderByDescending(x => x.Method) : q.OrderBy(x => x.Method),
            "paidat" => isDesc ? q.OrderByDescending(x => x.PaidAt) : q.OrderBy(x => x.PaidAt),
            _ => isDesc ? q.OrderByDescending(x => x.CreatedAt) : q.OrderBy(x => x.CreatedAt)
        };

        var totalCount = await q.CountAsync();
        var items = await q
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedList<Payment>(items, query.PageNumber, query.PageSize, totalCount);
    }

    public async Task<List<PaymentEvent>> GetEventsByPaymentIdAsync(long paymentId)
    {
        return await _context.PaymentEvents
            .Where(e => e.PaymentId == paymentId)
            .OrderByDescending(e => e.OccurredAt)
            .ToListAsync();
    }

    public async Task AddEventAsync(PaymentEvent paymentEvent)
    {
        await _context.PaymentEvents.AddAsync(paymentEvent);
    }

    public async Task<PaymentSummaryDto> GetSummaryAsync()
    {
        var rawStats = await _dbSet
            .GroupBy(p => p.Status)
            .Select(g => new
            {
                Status = g.Key,
                Count = g.Count(),
                TotalAmount = g.Sum(x => x.Amount)
            })
            .ToListAsync();

        var summary = new PaymentSummaryDto();
        foreach (var stat in rawStats)
        {
            switch (stat.Status)
            {
                case PaymentStatus.Pending:
                    summary.PendingCount = stat.Count;
                    summary.PendingAmount = stat.TotalAmount;
                    break;
                case PaymentStatus.Paid:
                    summary.PaidCount = stat.Count;
                    summary.PaidAmount = stat.TotalAmount;
                    break;
                case PaymentStatus.Failed:
                    summary.FailedCount = stat.Count;
                    break;
                case PaymentStatus.Refunded:
                    summary.RefundedCount = stat.Count;
                    summary.RefundedAmount = stat.TotalAmount;
                    break;
            }
        }
        return summary;
    }
}
