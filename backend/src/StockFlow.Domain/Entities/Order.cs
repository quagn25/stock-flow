using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities
{
    public class Order : BaseEntity<int>
    {
        public string OrderCode { get; private set; } = string.Empty;
        public int CustomerId { get; private set; }
        public OrderStatus Status { get; private set; } = OrderStatus.Pending;

        public decimal SubTotal { get; private set; }
        public decimal ShippingFee { get; private set; }
        public decimal DiscountAmount { get; private set; }
        public decimal TotalAmount { get; private set; }

        public string RecipientName { get; private set; } = string.Empty;
        public string RecipientPhone { get; private set; } = string.Empty;
        public string ShippingAddress { get; private set; } = string.Empty;

        // Navigation Properties đã được trả lại!
        public Customer Customer { get; private set; } = null!;
        public ICollection<OrderItem> OrderItems { get; private set; } = new List<OrderItem>();
        public Payment Payment {get; private set; } = null!;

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
    }
}