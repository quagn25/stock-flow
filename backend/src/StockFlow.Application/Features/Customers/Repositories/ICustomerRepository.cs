using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Domain.Entities;
using StockFlow.Application.Features.Customers.DTOs;

namespace StockFlow.Application.Features.Customers.Repositories;

public interface ICustomerRepository : IRepository<Customer, int>
{
    Task<Customer?> GetByUserIdAsync(Guid userId);
    Task<Customer?> GetByUserIdWithAddressesAsync(Guid userId);
    Task<Customer?> GetByUserIdWithAddressesAndOrdersAsync(Guid userId);
    Task<(IEnumerable<Customer> Items, int TotalCount)> GetPagedCustomersAsync(CustomerListQuery query);
    Task<bool> ExistsByUserIdAsync(Guid userId);
}
