using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.PurchaseOrders.DTOs;

public class PurchaseOrderDto
{
    public long Id { get; set; }
    public string POCode { get; set; } = string.Empty;
    public int SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public PurchaseOrderStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime? ExpectedDeliveryDate { get; set; }
    public DateTime? ReceivedDate { get; set; }
    public Guid CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public List<PurchaseOrderItemDto> Items { get; set; } = new();
}
