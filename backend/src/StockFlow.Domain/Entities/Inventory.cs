namespace StockFlow.Domain.Entities
{
    public class Inventory : BaseEntity<int>
    {
        public int ProductId { get; private set; }
        public int Quantity { get; private set; }
        public int MinimumStock { get; private set; }

        // Navigation Properties đã được trả lại!
        public Product Product { get; private set; } = null!;

        private Inventory() { }

        public Inventory(int productId, int minimumStock = 5)
        {
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (minimumStock < 0) throw new ArgumentException("MinimumStock cannot be negative", nameof(minimumStock));

            ProductId = productId;
            Quantity = 0; 
            MinimumStock = minimumStock;
        }
    }
}