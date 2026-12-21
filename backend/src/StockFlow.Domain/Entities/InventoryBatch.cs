using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;

namespace StockFlow.Domain.Entities;

public class InventoryBatch : BaseEntity<long>
{
    public int ProductId { get; private set; }
    public string BatchNumber { get; private set; } = string.Empty;
    public DateTime? ManufacturingDate { get; private set; }
    public DateTime? ExpiryDate { get; private set; }
    public int Quantity { get; private set; }
    public int ReservedQuantity { get; private set; }
    public decimal UnitCost { get; private set; }
    public BatchStatus Status { get; private set; } = BatchStatus.Active;
    public byte[] Version { get; private set; } = null!;

    public int AvailableQuantity => Math.Max(0, Quantity - ReservedQuantity);

    public Product Product { get; private set; } = null!;

    private InventoryBatch() { }

    public InventoryBatch(
        int productId,
        string batchNumber,
        int quantity,
        decimal unitCost,
        DateTime? manufacturingDate = null,
        DateTime? expiryDate = null)
    {
        if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
        if (string.IsNullOrWhiteSpace(batchNumber)) throw new ArgumentException("BatchNumber is required", nameof(batchNumber));
        if (quantity < 0) throw new ArgumentException("Quantity cannot be negative", nameof(quantity));
        if (unitCost < 0) throw new ArgumentException("UnitCost cannot be negative", nameof(unitCost));
        if (manufacturingDate.HasValue && expiryDate.HasValue && expiryDate.Value.Date < manufacturingDate.Value.Date)
            throw new BusinessRuleException("Hạn sử dụng không được nhỏ hơn ngày sản xuất.");

        ProductId = productId;
        BatchNumber = batchNumber.Trim().ToUpperInvariant();
        Quantity = quantity;
        ReservedQuantity = 0;
        UnitCost = unitCost;
        ManufacturingDate = manufacturingDate;
        ExpiryDate = expiryDate;
        Status = quantity == 0 ? BatchStatus.Depleted : BatchStatus.Active;
    }

    public void AddQuantity(int amount)
    {
        if (amount <= 0) throw new ArgumentException("Số lượng nhập lô phải lớn hơn 0.", nameof(amount));
        if (Status == BatchStatus.Expired || Status == BatchStatus.Quarantined)
            throw new BusinessRuleException($"Không thể nhập thêm vào lô {BatchNumber} đang ở trạng thái {Status}.");

        Quantity += amount;
        Status = BatchStatus.Active;
    }

    public void DeductQuantity(int amount)
    {
        if (amount <= 0) throw new ArgumentException("Số lượng xuất lô phải lớn hơn 0.", nameof(amount));
        if (Status != BatchStatus.Active)
            throw new BusinessRuleException($"Lô {BatchNumber} không ở trạng thái hoạt động ({Status}).");
        if (AvailableQuantity < amount)
            throw new BusinessRuleException($"Lô {BatchNumber} không đủ số lượng khả dụng (còn {AvailableQuantity}, yêu cầu {amount}).");

        Quantity -= amount;
        if (Quantity == 0 && ReservedQuantity == 0)
        {
            Status = BatchStatus.Depleted;
        }
    }

    public void MarkExpired()
    {
        Status = BatchStatus.Expired;
    }

    public void Quarantine()
    {
        Status = BatchStatus.Quarantined;
    }
}
