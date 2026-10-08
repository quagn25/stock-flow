using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Orders.Repositories
{
    public interface IOrderRepository : IRepository<Order, long>
    {
        Task<Order?> GetByIdWithDetailsAsync(long id);
        Task<PagedList<Order>> GetPagedOrdersAsync(OrderListQuery query);
        Task<string> GenerateOrderCodeAsync();
    }
}
