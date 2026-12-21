using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class PurchaseOrderConfiguration : IEntityTypeConfiguration<PurchaseOrder>
{
    public void Configure(EntityTypeBuilder<PurchaseOrder> builder)
    {
        builder.ToTable("Purchase_Orders");

        // Khóa chính
        builder.HasKey(po => po.Id);

        // Thuộc tính
        builder.Property(po => po.POCode)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(po => po.Status)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsConcurrencyToken()
            .IsRequired();

        builder.Property(po => po.TotalAmount)
            .HasPrecision(18, 2)
            .IsRequired();

        // Indexes
        builder.HasIndex(po => po.POCode)
            .IsUnique();
        builder.HasIndex(po => po.SupplierId);
        builder.HasIndex(po => po.Status);

        // Quan hệ với Supplier
        builder.HasOne(po => po.Supplier)
            .WithMany(s => s.PurchaseOrders)
            .HasForeignKey(po => po.SupplierId)
            .OnDelete(DeleteBehavior.Restrict);

        // Quan hệ FK với User (Identity model ở Infrastructure/Identity)
        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(po => po.CreatedByUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}