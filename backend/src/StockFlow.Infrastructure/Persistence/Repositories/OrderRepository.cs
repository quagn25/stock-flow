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
                .Include(o => o.OrderItems)
                    .ThenInclude(i => i.Product)
                .FirstOrDefaultAsync(o => o.Id == id);
        }

        public async Task<PagedList<Order>> GetPagedOrdersAsync(OrderListQuery query)
        {
            var q = _dbSet
                .Include(o => o.Customer)
                .AsQueryable();

            if (query.CustomerId.HasValue)
            {
                q = q.Where(x => x.CustomerId == query.CustomerId.Value);
            }

            if (!string.IsNullOrWhiteSpace(query.OrderCode))
            {
                q = q.Where(x => x.OrderCode.Contains(query.OrderCode));
            }

            if (query.Status.HasValue)
            {
                q = q.Where(x => x.Status == query.Status.Value);
            }

            q = q.OrderByDescending(x => x.CreatedAt);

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
