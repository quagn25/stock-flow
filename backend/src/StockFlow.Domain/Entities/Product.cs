namespace StockFlow.Domain.Entities
{
    public class Product : BaseEntity<int>
    {
        public string SKU {get; private set;} = string.Empty;
        public string Name {get; private set;} = string.Empty;
        public string? Description {get; private set;}
        public decimal SellingPrice {get; private set;}
        public decimal CostPrice {get; private set;}
        public bool IsActive {get; private set;}
        public int CategoryId {get; private set;} //khoa ngoai
        public Category Category {get; private set;} = null!; // tu Product co the noi sang Category
        public Inventory Inventory {get; private set;} = null!;
        public ICollection<SupplierProduct> SupplierProducts {get; set;} = new List<SupplierProduct>();
        private Product(){}

        public Product(string sku, string name, decimal sellingPrice, decimal costPrice, int categoryId, string? description = null)
        {
             if (string.IsNullOrWhiteSpace(sku))
            throw new ArgumentException(
                "SKU cannot be empty.",
                nameof(sku));

            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException(
                    "Product name cannot be empty.",
                    nameof(name));

            if (sellingPrice < 0)
                throw new ArgumentException(
                    "Selling price cannot be negative.",
                    nameof(sellingPrice));

            if (costPrice < 0)
                throw new ArgumentException(
                    "Cost price cannot be negative.",
                    nameof(costPrice));

            if (categoryId <= 0)
                throw new ArgumentException(
                    "CategoryId must be greater than 0.",
                    nameof(categoryId));

            SKU = sku.Trim().ToUpperInvariant();
            Name = name.Trim();
            Description = description?.Trim();
            SellingPrice = sellingPrice;
            CostPrice = costPrice;
            CategoryId = categoryId;
            IsActive = true;
        }

        public void UpdateInformation(string sku, string name, decimal sellingPrice, decimal costPrice, int categoryId, string? description = null)
        {
            if (string.IsNullOrWhiteSpace(sku))
            throw new ArgumentException(
                "SKU cannot be empty.",
                nameof(sku));

            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException(
                    "Product name cannot be empty.",
                    nameof(name));

            if (sellingPrice < 0)
                throw new ArgumentException(
                    "Selling price cannot be negative.",
                    nameof(sellingPrice));

            if (costPrice < 0)
                throw new ArgumentException(
                    "Cost price cannot be negative.",
                    nameof(costPrice));

            if (categoryId <= 0)
                throw new ArgumentException(
                    "CategoryId must be greater than 0.",
                    nameof(categoryId));

            Name = name.Trim();
            Description = description?.Trim();
            SellingPrice = sellingPrice;
            CostPrice = costPrice;
            CategoryId = categoryId;

            UpdatedAt = DateTime.UtcNow;
        }

        public void ChangeSellingPrice(decimal newPrice)
        {
            if (newPrice < 0)
                throw new ArgumentException("Selling price cannot be negative.", nameof(newPrice));

            SellingPrice = newPrice;
            UpdatedAt = DateTime.UtcNow;
        }
        
        public void Activate() { IsActive = true; UpdatedAt = DateTime.UtcNow; }
        public void Deactivate() { IsActive = false; UpdatedAt = DateTime.UtcNow; }

    }
}