using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;

namespace StockFlow.Domain.Entities
{
    public class PurchaseOrder : BaseEntity<long>
    {
        public string POCode { get; private set; } = string.Empty;
        public int SupplierId { get; private set; }
        public PurchaseOrderStatus Status { get; private set; } = PurchaseOrderStatus.Draft;
        public decimal TotalAmount { get; private set; }
        public DateTime? ExpectedDeliveryDate { get; private set; }
        public DateTime? ReceivedDate { get; private set; }
        
        public Guid CreatedByUserId { get; private set; }

        public Supplier Supplier { get; private set; } = null!;
        public ICollection<PurchaseOrderItem> PurchaseOrderItems { get; private set; } = new List<PurchaseOrderItem>();

        private PurchaseOrder() { }

        public PurchaseOrder(string poCode, int supplierId, Guid createdByUserId, DateTime? expectedDeliveryDate = null)
        {
            if (string.IsNullOrWhiteSpace(poCode)) throw new ArgumentException("POCode is required", nameof(poCode));
            if (supplierId <= 0) throw new ArgumentException("Invalid SupplierId", nameof(supplierId));

            POCode = poCode;
            SupplierId = supplierId;
            CreatedByUserId = createdByUserId;
            Status = PurchaseOrderStatus.Draft;
            ExpectedDeliveryDate = expectedDeliveryDate;
            TotalAmount = 0;
        }

        public void UpdateExpectedDeliveryDate(DateTime? expectedDeliveryDate)
        {
            if (Status != PurchaseOrderStatus.Draft)
                throw new BusinessRuleException("Chỉ có thể cập nhật ngày dự kiến khi đơn hàng đang ở trạng thái Nháp (Draft).");
            
            ExpectedDeliveryDate = expectedDeliveryDate;
        }

        public void ReplaceItems(IEnumerable<PurchaseOrderItem> newItems)
        {
            if (Status != PurchaseOrderStatus.Draft)
                throw new BusinessRuleException("Chỉ có thể thay đổi sản phẩm khi đơn hàng đang ở trạng thái Nháp (Draft).");

            PurchaseOrderItems.Clear();
            
            foreach (var item in newItems)
            {
                PurchaseOrderItems.Add(item);
            }

            RecalculateTotalAmount();
        }

        private void RecalculateTotalAmount()
        {
            TotalAmount = PurchaseOrderItems.Sum(x => x.SubTotal);
        }

        public void Confirm()
        {
            if (Status != PurchaseOrderStatus.Draft)
                throw new BusinessRuleException("Chỉ có thể xác nhận đơn hàng khi đang ở trạng thái Nháp (Draft).");
            
            if (!PurchaseOrderItems.Any())
                throw new BusinessRuleException("Không thể xác nhận đơn hàng chưa có sản phẩm.");

            Status = PurchaseOrderStatus.Ordered;
        }

        public void Cancel()
        {
            if (Status == PurchaseOrderStatus.Received || Status == PurchaseOrderStatus.Cancelled)
                throw new BusinessRuleException("Không thể hủy đơn hàng đã Nhận hoặc đã Hủy.");

            Status = PurchaseOrderStatus.Cancelled;
        }

        public void Receive(DateTime receivedDate)
        {
            if (Status != PurchaseOrderStatus.Ordered)
                throw new BusinessRuleException("Chỉ có thể nhận hàng khi đơn hàng ở trạng thái Đã đặt (Ordered).");

            Status = PurchaseOrderStatus.Received;
            ReceivedDate = receivedDate;
        }
    }
}
