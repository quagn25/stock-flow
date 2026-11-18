namespace StockFlow.Domain.Entities
{
    public class PurchaseOrderItem : BaseEntity<long>
    {
        public long PurchaseOrderId { get; private set; }
        public int ProductId { get; private set; }
        public int Quantity { get; private set; }
        public decimal UnitCost { get; private set; }
        public decimal SubTotal { get; private set; }

        // Navigation Properties đã được trả lại!
        public PurchaseOrder PurchaseOrder { get; private set; } = null!;
        public Product Product { get; private set; } = null!;

        private PurchaseOrderItem() { }

        public PurchaseOrderItem(long purchaseOrderId, int productId, int quantity, decimal unitCost)
        {
            if (purchaseOrderId < 0) throw new ArgumentException("Invalid PurchaseOrderId", nameof(purchaseOrderId));
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (quantity <= 0) throw new ArgumentException("Quantity must be greater than zero", nameof(quantity));
            if (unitCost < 0) throw new ArgumentException("UnitPrice cannot be negative", nameof(unitCost));

            PurchaseOrderId = purchaseOrderId;
            ProductId = productId;
            Quantity = quantity;
            UnitCost = unitCost;
            SubTotal = quantity * unitCost; // Tự động tính thành tiền
        }
    }
}
