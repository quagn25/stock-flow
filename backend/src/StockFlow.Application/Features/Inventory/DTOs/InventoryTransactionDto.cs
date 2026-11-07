using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryTransactionDto
{
    public long Id { get; set; }
    public int ProductId { get; set; }
    public string ProductSKU { get; set; } = string.Empty;
    public string Sku => ProductSKU;
    public string ProductName { get; set; } = string.Empty;
    public TransactionType Type { get; set; }
    public string TypeName => Type.ToString();
    public int QuantityChange { get; set; }
    public int QuantityAfter { get; set; }
    public string? Note { get; set; }
    public Guid CreatedByUserId { get; set; }
    public string CreatedByUserName { get; set; } = string.Empty;
    public long? OrderId { get; set; }
    public long? PurchaseOrderId { get; set; }
    public DateTime CreatedAt { get; set; }
}
