namespace StockFlow.Domain.Entities
{
    public class OrderItem : BaseEntity<long>
    {
        public long OrderId { get; private set; }
        public int ProductId { get; private set; }
        public int Quantity { get; private set; }
        public decimal UnitPrice { get; private set; }
        public decimal UnitCost { get; private set; }
        public decimal SubTotal { get; private set; }

        // Navigation Properties đã được trả lại!
        public Order Order { get; private set; } = null!;
        public Product Product { get; private set; } = null!;

        private OrderItem() { }

        public OrderItem(long orderId, int productId, int quantity, decimal unitPrice, decimal unitCost = 0)
        {
            if (orderId < 0) throw new ArgumentException("Invalid OrderId", nameof(orderId));
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (quantity <= 0) throw new ArgumentException("Quantity must be greater than zero", nameof(quantity));
            if (unitPrice < 0) throw new ArgumentException("UnitPrice cannot be negative", nameof(unitPrice));
            if (unitCost < 0) throw new ArgumentException("UnitCost cannot be negative", nameof(unitCost));

            OrderId = orderId;
            ProductId = productId;
            Quantity = quantity;
            UnitPrice = unitPrice;
            UnitCost = unitCost;
            SubTotal = quantity * unitPrice;
        }
    }
}
