using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.Services
{
    public interface IOrderService
    {
        // For Customer
        Task<Result<OrderDto>> CreateOrderAsync(Guid userId, CreateOrderRequest request);
        Task<Result<PagedList<OrderDto>>> GetMyOrdersAsync(Guid userId, OrderListQuery query);
        Task<Result<OrderDto>> GetMyOrderByIdAsync(Guid userId, long id);
        Task<Result<OrderDto>> CancelMyOrderAsync(Guid userId, long id);
        
        // For Admin & Staff
        Task<Result<PagedList<OrderDto>>> GetAllOrdersAsync(OrderListQuery query);
        Task<Result<OrderDto>> GetOrderByIdAsync(long id);
        Task<Result<OrderDto>> UpdateOrderStatusAsync(long id, OrderStatus newStatus, Guid currentUserId);
        Task<Result<OrderDto>> UpdateShippingDetailsAsync(long id, UpdateShippingDetailsRequest request, Guid currentUserId);
    }
}
