using Microsoft.EntityFrameworkCore;

using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.Infrastructure.Persistence.Repositories;

public class CustomerRepository : Repository<Customer, int>, ICustomerRepository
{
    public CustomerRepository(AppDbContext context) : base(context)
    {
    }

    public async Task<bool> ExistsByUserIdAsync(Guid userId)
    {
        return await _dbSet.AnyAsync(x => x.UserId == userId);
    }

    public async Task<Customer?> GetByUserIdAsync(Guid userId)
    {
        return await _dbSet.FirstOrDefaultAsync(x => x.UserId == userId);
    }

    public async Task<Customer?> GetByUserIdWithAddressesAndOrdersAsync(Guid userId)
    {
        return await _dbSet
            .Include(x => x.CustomerAddresses)
            .Include(x => x.Orders)
            .FirstOrDefaultAsync(x => x.UserId == userId);
    }

    public async Task<Customer?> GetByUserIdWithAddressesAsync(Guid userId)
    {
        return await _dbSet
            .Include(x => x.CustomerAddresses)
            .FirstOrDefaultAsync(x => x.UserId == userId);
    }

    public async Task<Customer?> GetByIdWithOrdersAsync(int id)
    {
        return await _dbSet
            .Include(x => x.Orders)
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<(IEnumerable<CustomerSummaryDto> Items, int TotalCount)> GetPagedCustomersAsync(CustomerListQuery query)
    {
        var dbQuery = _dbSet.AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.ToLower();
            dbQuery = dbQuery.Where(x =>
                x.FullName.ToLower().Contains(search) ||
                x.Email.ToLower().Contains(search) ||
                x.PhoneNumber.Contains(search) ||
                x.CustomerCode.ToLower().Contains(search));
        }

        var totalCount = await dbQuery.CountAsync();

        var items = await dbQuery
            .OrderByDescending(x => x.Id)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(x => new CustomerSummaryDto
            {
                Id = x.Id,
                UserId = x.UserId,
                CustomerCode = x.CustomerCode,
                FullName = x.FullName,
                Email = x.Email,
                PhoneNumber = x.PhoneNumber,
                TotalOrders = x.Orders.Count(),
                CreatedAt = x.CreatedAt
            })
            .ToListAsync();

        return (items, totalCount);
    }
}
