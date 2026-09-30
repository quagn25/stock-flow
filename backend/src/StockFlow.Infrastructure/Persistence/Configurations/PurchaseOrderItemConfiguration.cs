using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class PurchaseOrderItemConfiguration : IEntityTypeConfiguration<PurchaseOrderItem>
{
    public void Configure(EntityTypeBuilder<PurchaseOrderItem> builder)
    {
        builder.ToTable("Purchase_Order_Items");

        // Khóa chính
        builder.HasKey(poi => poi.Id);

        // Thuộc tính
        builder.Property(poi => poi.Quantity)
            .IsRequired();

        builder.Property(poi => poi.UnitCost)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(poi => poi.SubTotal)
            .HasPrecision(18, 2)
            .IsRequired();

        // Indexes
        builder.HasIndex(poi => poi.PurchaseOrderId);
        builder.HasIndex(poi => poi.ProductId);

        // Quan hệ với PurchaseOrder
        builder.HasOne(poi => poi.PurchaseOrder)
            .WithMany(po => po.PurchaseOrderItems)
            .HasForeignKey(poi => poi.PurchaseOrderId)
            .OnDelete(DeleteBehavior.Cascade);

        // Quan hệ với Product
        builder.HasOne(poi => poi.Product)
            .WithMany()
            .HasForeignKey(poi => poi.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
