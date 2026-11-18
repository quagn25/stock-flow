using Microsoft.EntityFrameworkCore;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Repositories
{
    public class OrderRepository : Repository<Order, long>, IOrderRepository
    {
        public OrderRepository(AppDbContext context) : base(context)
        {
        }

        public async Task<Order?> GetByIdWithDetailsAsync(long id)
        {
            return await _dbSet
                .Include(o => o.Customer)
                .Include(o => o.Payment)
                .Include(o => o.OrderItems)
                    .ThenInclude(i => i.Product)
                .FirstOrDefaultAsync(o => o.Id == id);
        }

        public async Task<PagedList<Order>> GetPagedOrdersAsync(OrderListQuery query)
        {
            var q = _dbSet
                .Include(o => o.Customer)
                .Include(o => o.Payment)
                .Include(o => o.OrderItems)
                    .ThenInclude(i => i.Product)
                .AsQueryable();

            if (query.CustomerId.HasValue)
            {
                q = q.Where(x => x.CustomerId == query.CustomerId.Value);
            }

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim();
                q = q.Where(x => x.OrderCode.Contains(search) || 
                                 x.RecipientPhone.Contains(search) || 
                                 (x.Customer != null && x.Customer.FullName.Contains(search)));
            }

            if (query.Status.HasValue)
            {
                q = q.Where(x => x.Status == query.Status.Value);
            }

            if (query.PaymentStatus.HasValue)
            {
                q = q.Where(x => x.Payment != null && x.Payment.Status == query.PaymentStatus.Value);
            }

            if (query.PaymentMethod.HasValue)
            {
                q = q.Where(x => x.Payment != null && x.Payment.Method == query.PaymentMethod.Value);
            }

            if (query.FromDate.HasValue)
            {
                q = q.Where(x => x.CreatedAt >= query.FromDate.Value);
            }

            if (query.ToDate.HasValue)
            {
                q = q.Where(x => x.CreatedAt <= query.ToDate.Value);
            }

            bool isDescending = string.Equals(query.SortDirection, "asc", StringComparison.OrdinalIgnoreCase) ? false : true;

            q = query.SortBy?.ToLower() switch
            {
                "createdat" => isDescending ? q.OrderByDescending(x => x.CreatedAt) : q.OrderBy(x => x.CreatedAt),
                "totalamount" => isDescending ? q.OrderByDescending(x => x.TotalAmount) : q.OrderBy(x => x.TotalAmount),
                "status" => isDescending ? q.OrderByDescending(x => x.Status) : q.OrderBy(x => x.Status),
                _ => q.OrderByDescending(x => x.CreatedAt)
            };

            var totalCount = await q.CountAsync();
            var items = await q
                .Skip((query.PageNumber - 1) * query.PageSize)
                .Take(query.PageSize)
                .ToListAsync();

            return new PagedList<Order>(items, query.PageNumber, query.PageSize, totalCount);
        }

        public async Task<string> GenerateOrderCodeAsync()
        {
            // Định dạng mã: ORD-YYYYMMDD-XXXX
            var datePart = DateTime.UtcNow.ToString("yyyyMMdd");
            var prefix = $"ORD-{datePart}-";

            var lastOrder = await _dbSet
                .Where(x => x.OrderCode.StartsWith(prefix))
                .OrderByDescending(x => x.OrderCode)
                .FirstOrDefaultAsync();

            if (lastOrder == null)
            {
                return prefix + "0001";
            }

            var lastNumberStr = lastOrder.OrderCode.Substring(prefix.Length);
            if (int.TryParse(lastNumberStr, out int lastNumber))
            {
                return prefix + (lastNumber + 1).ToString("D4");
            }

            return prefix + "0001";
        }
    }
}
