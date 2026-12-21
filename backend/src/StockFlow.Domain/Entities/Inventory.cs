namespace StockFlow.Domain.Entities
{
    public class Inventory : BaseEntity<int>
    {
        public int ProductId { get; private set; }
        public int Quantity { get; private set; }
        public int ReservedQuantity { get; private set; }
        public int MinimumStock { get; private set; }
        public int MaximumStock { get; private set; }
        public int AvailableQuantity => Math.Max(0, Quantity - ReservedQuantity);
        public byte[] Version { get; private set; } = null!;

        // Navigation Properties đã được trả lại!
        public Product Product { get; private set; } = null!;

        private Inventory() { }

        public Inventory(int productId, int minimumStock = 5, int maximumStock = 0)
        {
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (minimumStock < 0) throw new ArgumentException("MinimumStock cannot be negative", nameof(minimumStock));
            if (maximumStock < 0) throw new ArgumentException("MaximumStock cannot be negative", nameof(maximumStock));

            ProductId = productId;
            Quantity = 0;
            ReservedQuantity = 0;
            MinimumStock = minimumStock;
            MaximumStock = maximumStock;
        }

        public void AddStock(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng thêm vào kho phải lớn hơn 0.", nameof(amount));
            Quantity += amount;
        }

        public void RemoveStock(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng xuất kho phải lớn hơn 0.", nameof(amount));
            if (AvailableQuantity < amount) throw new Domain.Exceptions.BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ số lượng khả dụng trong kho.");
            Quantity -= amount;
        }

        public void ReserveStock(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng giữ chỗ phải lớn hơn 0.", nameof(amount));
            if (AvailableQuantity < amount) throw new Domain.Exceptions.BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ tồn khả dụng để giữ chỗ.");
            ReservedQuantity += amount;
        }

        public void ReleaseReservation(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng hủy giữ chỗ phải lớn hơn 0.", nameof(amount));
            ReservedQuantity = Math.Max(0, ReservedQuantity - amount);
        }

        public void CommitReservation(int amount)
        {
            if (amount <= 0) throw new ArgumentException("Số lượng xuất giữ chỗ phải lớn hơn 0.", nameof(amount));
            if (ReservedQuantity < amount) throw new Domain.Exceptions.BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ số lượng giữ chỗ để xuất (giữ chỗ: {ReservedQuantity}, yêu cầu: {amount}).");
            if (Quantity < amount) throw new Domain.Exceptions.BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ số lượng trong kho.");
            Quantity -= amount;
            ReservedQuantity -= amount;
        }

        public void UpdateMinimumStock(int newMinimumStock)
        {
            if (newMinimumStock < 0) throw new ArgumentException("MinimumStock cannot be negative", nameof(newMinimumStock));
            MinimumStock = newMinimumStock;
        }

        public void UpdateMaximumStock(int newMaximumStock)
        {
            if (newMaximumStock < 0) throw new ArgumentException("MaximumStock cannot be negative", nameof(newMaximumStock));
            if (newMaximumStock > 0 && newMaximumStock < MinimumStock)
                throw new Domain.Exceptions.BusinessRuleException("MaximumStock không được nhỏ hơn MinimumStock.");
            MaximumStock = newMaximumStock;
        }
    }
}