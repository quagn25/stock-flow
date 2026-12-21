using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class InventoryConfiguration : IEntityTypeConfiguration<Inventory>
{
    public void Configure(EntityTypeBuilder<Inventory> builder)
    {
        builder.ToTable("Inventories");

        builder.HasKey(i => i.Id);

        builder.Property(i => i.Quantity).IsRequired();
        builder.Property(i => i.ReservedQuantity).HasDefaultValue(0).IsRequired();
        builder.Property(i => i.MinimumStock).HasDefaultValue(5);
        builder.Property(i => i.MaximumStock).HasDefaultValue(0).IsRequired();
        builder.Ignore(i => i.AvailableQuantity);

        // Unique Index: Mỗi sản phẩm chỉ có 1 bản ghi tồn kho tương ứng
        builder.HasIndex(i => i.ProductId).IsUnique();

        // Concurrency token
        builder.Property(i => i.Version).IsRowVersion();

        // Quan hệ 1-1 với Product
        builder.HasOne(i => i.Product)
            .WithOne(p => p.Inventory)
            .HasForeignKey<Inventory>(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}