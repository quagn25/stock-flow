using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities
{
    public class PurchaseOrder : BaseEntity<int>
    {
        public string POCode { get; private set; } = string.Empty;
        public int SupplierId { get; private set; }
        public PurchaseOrderStatus Status { get; private set; } = PurchaseOrderStatus.Draft;
        public decimal TotalAmount { get; private set; }
        public DateTime? ExpectedDeliveryDate { get; private set; }
        public DateTime? ReceivedDate { get; private set; }
        
        public Guid CreatedByUserId { get; private set; }

        // Navigation Properties đã được trả lại!
        public Supplier Supplier { get; private set; } = null!;
        public ICollection<PurchaseOrderItem> PurchaseOrderItems { get; private set; } = new List<PurchaseOrderItem>();

        private PurchaseOrder() { }

        public PurchaseOrder(string poCode, int supplierId, Guid createdByUserId)
        {
            if (string.IsNullOrWhiteSpace(poCode)) throw new ArgumentException("POCode is required", nameof(poCode));
            if (supplierId <= 0) throw new ArgumentException("Invalid SupplierId", nameof(supplierId));

            POCode = poCode;
            SupplierId = supplierId;
            CreatedByUserId = createdByUserId;
            Status = PurchaseOrderStatus.Draft;
            TotalAmount = 0;
        }
    }
}
