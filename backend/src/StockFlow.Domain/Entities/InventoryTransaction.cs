using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities
{
    public class InventoryTransaction : BaseEntity<long>
    {
        public int ProductId { get; private set; }
        public TransactionType Type { get; private set; }
        public int QuantityChange { get; private set; }
        public int QuantityAfter { get; private set; }
        public string? Note { get; private set; }
        public Guid CreatedByUserId { get; private set; }

        public long? OrderId { get; private set; }
        public long? PurchaseOrderId { get; private set; }
        public long? InventoryBatchId { get; private set; }

        // Navigation Properties đã được trả lại!
        public Product Product { get; private set; } = null!;
        public Order? Order { get; private set; }
        public PurchaseOrder? PurchaseOrder { get; private set; }
        public InventoryBatch? InventoryBatch { get; private set; }

        private InventoryTransaction() { }

        public InventoryTransaction(int productId, TransactionType type, int quantityChange, int quantityAfter, Guid createdByUserId, long? orderId = null, long? purchaseOrderId = null, string? note = null, long? inventoryBatchId = null)
        {
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (quantityChange == 0) throw new ArgumentException("QuantityChange cannot be zero", nameof(quantityChange));
            if (quantityAfter < 0) throw new ArgumentException("QuantityAfter cannot be negative", nameof(quantityAfter));

            ProductId = productId;
            Type = type;
            QuantityChange = quantityChange;
            QuantityAfter = quantityAfter;
            CreatedByUserId = createdByUserId;
            OrderId = orderId;
            PurchaseOrderId = purchaseOrderId;
            InventoryBatchId = inventoryBatchId;
            Note = note;
        }
    }
}
