using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryBatchDto
{
    public long Id { get; set; }
    public int ProductId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public int Quantity { get; set; }
    public int ReservedQuantity { get; set; }
    public int AvailableQuantity { get; set; }
    public decimal UnitCost { get; set; }
    public BatchStatus Status { get; set; }
    public int? DaysUntilExpiry { get; set; }
}

public class CreateInventoryBatchRequest
{
    public int ProductId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }
    public DateTime? ManufacturingDate { get; set; }
    public DateTime? ExpiryDate { get; set; }
}
