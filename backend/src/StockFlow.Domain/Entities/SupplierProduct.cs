namespace StockFlow.Domain.Entities
{
    public class SupplierProduct
    {
        public int SupplierId { get; private set; }
        public int ProductId { get; private set; }
        public decimal SupplyPrice { get; private set; }

        // Navigation Properties đã được trả lại!
        public Supplier Supplier { get; private set; } = null!;
        public Product Product { get; private set; } = null!;

        private SupplierProduct() { }

        public SupplierProduct(int supplierId, int productId, decimal supplyPrice)
        {
            if (supplierId <= 0) throw new ArgumentException("Invalid SupplierId", nameof(supplierId));
            if (productId <= 0) throw new ArgumentException("Invalid ProductId", nameof(productId));
            if (supplyPrice < 0) throw new ArgumentException("SupplyPrice cannot be negative", nameof(supplyPrice));

            SupplierId = supplierId;
            ProductId = productId;
            SupplyPrice = supplyPrice;
        }
    }
}
