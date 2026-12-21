using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities
{
    public class Order : BaseEntity<long>
    {
        public string OrderCode { get; private set; } = string.Empty;
        public int CustomerId { get; private set; }
        public OrderStatus Status { get; private set; } = OrderStatus.Pending;

        public decimal SubTotal { get; private set; }
        public decimal ShippingFee { get; private set; }
        public decimal DiscountAmount { get; private set; }
        public decimal TotalAmount { get; private set; }
        public string? CouponCode { get; private set; }
        public string? IdempotencyKey { get; private set; }

        public string RecipientName { get; private set; } = string.Empty;
        public string RecipientPhone { get; private set; } = string.Empty;
        public string ShippingAddress { get; private set; } = string.Empty;

        // Thông tin vận chuyển & Logistics (Giai đoạn 2)
        public string? CarrierName { get; private set; }
        public string? TrackingCode { get; private set; }
        public DateTime? EstimatedDeliveryDate { get; private set; }
        public string? ShippingNotes { get; private set; }

        // Navigation Properties đã được trả lại!
        public Customer Customer { get; private set; } = null!;
        public ICollection<OrderItem> OrderItems { get; private set; } = new List<OrderItem>();
        public Payment Payment { get; private set; } = null!;

        private Order() { }

        public Order(string orderCode, int customerId, string recipientName, string recipientPhone, string shippingAddress)
        {
            if (string.IsNullOrWhiteSpace(orderCode)) throw new ArgumentException("OrderCode is required", nameof(orderCode));
            if (customerId <= 0) throw new ArgumentException("Invalid CustomerId", nameof(customerId));
            if (string.IsNullOrWhiteSpace(recipientName)) throw new ArgumentException("RecipientName is required", nameof(recipientName));
            if (string.IsNullOrWhiteSpace(recipientPhone)) throw new ArgumentException("RecipientPhone is required", nameof(recipientPhone));
            if (string.IsNullOrWhiteSpace(shippingAddress)) throw new ArgumentException("ShippingAddress is required", nameof(shippingAddress));

            OrderCode = orderCode;
            CustomerId = customerId;
            RecipientName = recipientName;
            RecipientPhone = recipientPhone;
            ShippingAddress = shippingAddress;
            
            Status = OrderStatus.Pending;
            SubTotal = 0;
            ShippingFee = 0;
            DiscountAmount = 0;
            TotalAmount = 0;
        }

        public void AddItem(int productId, int quantity, decimal unitPrice, decimal unitCost = 0)
        {
            var item = new OrderItem(Id, productId, quantity, unitPrice, unitCost);
            OrderItems.Add(item);
        }

        public void SetIdempotencyKey(string? idempotencyKey)
        {
            IdempotencyKey = string.IsNullOrWhiteSpace(idempotencyKey) ? null : idempotencyKey.Trim();
        }

        public void CalculateTotal(decimal shippingFee = 0, decimal discountAmount = 0, string? couponCode = null)
        {
            SubTotal = OrderItems.Sum(x => x.SubTotal);
            ShippingFee = shippingFee;
            DiscountAmount = discountAmount;
            if (!string.IsNullOrWhiteSpace(couponCode))
            {
                CouponCode = couponCode.Trim().ToUpperInvariant();
            }
            TotalAmount = SubTotal + ShippingFee - DiscountAmount;
            if (TotalAmount < 0) TotalAmount = 0;
        }

        public void SetPayment(Payment payment)
        {
            Payment = payment;
        }

        public void UpdateShippingDetails(string? carrierName, string? trackingCode, DateTime? estimatedDeliveryDate = null, string? shippingNotes = null)
        {
            if (Status == OrderStatus.Completed || Status == OrderStatus.Cancelled)
                throw new InvalidOperationException("Cannot update shipping details for completed or cancelled orders");

            CarrierName = string.IsNullOrWhiteSpace(carrierName) ? null : carrierName.Trim();
            TrackingCode = string.IsNullOrWhiteSpace(trackingCode) ? null : trackingCode.Trim();
            EstimatedDeliveryDate = estimatedDeliveryDate;
            ShippingNotes = string.IsNullOrWhiteSpace(shippingNotes) ? null : shippingNotes.Trim();
        }

        public void Confirm()
        {
            if (Status != OrderStatus.Pending) throw new InvalidOperationException("Can only confirm pending orders");
            Status = OrderStatus.Confirmed;
        }

        public void StartProcessing()
        {
            if (Status != OrderStatus.Confirmed) throw new InvalidOperationException("Can only process confirmed orders");
            Status = OrderStatus.Processing;
        }

        public void Ship()
        {
            if (Status != OrderStatus.Processing) throw new InvalidOperationException("Can only ship processing orders");
            Status = OrderStatus.Shipped;
        }

        public void Complete()
        {
            if (Status != OrderStatus.Shipped) throw new InvalidOperationException("Can only complete shipped orders");
            Status = OrderStatus.Completed;
        }

        public void CompletePosOrder()
        {
            if (Status == OrderStatus.Cancelled) throw new InvalidOperationException("Cannot complete cancelled orders");
            Status = OrderStatus.Completed;
        }

        public void Cancel()
        {
            if (Status == OrderStatus.Completed) throw new InvalidOperationException("Cannot cancel completed orders");
            if (Status == OrderStatus.Cancelled) throw new InvalidOperationException("Order is already cancelled");
            Status = OrderStatus.Cancelled;
        }
    }
}
