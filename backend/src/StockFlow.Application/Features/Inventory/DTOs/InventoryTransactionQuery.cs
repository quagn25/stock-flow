using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryTransactionQuery
{
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public int? ProductId { get; set; }
    public TransactionType? Type { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public Guid? CreatedByUserId { get; set; }
    public long? OrderId { get; set; }
    public long? PurchaseOrderId { get; set; }
}
