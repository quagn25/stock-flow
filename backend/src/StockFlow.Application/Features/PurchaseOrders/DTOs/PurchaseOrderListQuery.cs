using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class PurchaseOrderListQuery
{
    public string? SearchTerm { get; set; }
    public int? SupplierId { get; set; }
    public PurchaseOrderStatus? Status { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
