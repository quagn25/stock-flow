namespace StockFlow.Domain.Entities
{
    public class Inventory : BaseEntity<int>
    {
        public int ProductId { get; private set; }
        public int Quantity { get; private set; }
        public int MinimumStock { get; private set; }
        public byte[] Version { get; private set; } = null!;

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

        public void AddStock(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng thêm vào kho phải lớn hơn 0.", nameof(amount));
            Quantity += amount;
        }

        public void RemoveStock(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng xuất kho phải lớn hơn 0.", nameof(amount));
            if (Quantity < amount) throw new Domain.Exceptions.BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ số lượng trong kho.");
            Quantity -= amount;
        }

        public void UpdateMinimumStock(int newMinimumStock)
        {
            if (newMinimumStock < 0) throw new ArgumentException("MinimumStock cannot be negative", nameof(newMinimumStock));
            MinimumStock = newMinimumStock;
        }
    }
}