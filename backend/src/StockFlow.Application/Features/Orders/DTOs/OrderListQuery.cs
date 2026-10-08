using StockFlow.Application.Common.Models;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.DTOs
{
    public class OrderListQuery
    {
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        public string? OrderCode { get; set; }
        public int? CustomerId { get; set; }
        public OrderStatus? Status { get; set; }
    }
}
