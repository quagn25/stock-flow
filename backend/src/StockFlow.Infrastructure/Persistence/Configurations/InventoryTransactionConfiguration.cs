using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class InventoryTransactionConfiguration : IEntityTypeConfiguration<InventoryTransaction>
{
    public void Configure(EntityTypeBuilder<InventoryTransaction> builder)
    {
        builder.ToTable("Inventory_Transactions");

        builder.HasKey(it => it.Id);

        builder.Property(it => it.Type)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(it => it.Note).HasMaxLength(500);

        builder.HasIndex(it => it.ProductId);
        builder.HasIndex(it => it.Type);
        builder.HasIndex(it => it.CreatedAt);

        // Quan hệ 1-N với Product
        builder.HasOne(it => it.Product)
            .WithMany()
            .HasForeignKey(it => it.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        // Thiết lập liên kết FK với User ở tầng Infrastructure
        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(it => it.CreatedByUserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Quan hệ với Order
        builder.HasOne(it => it.Order)
            .WithMany()
            .HasForeignKey(it => it.OrderId)
            .OnDelete(DeleteBehavior.SetNull);

        // Quan hệ với PurchaseOrder
        builder.HasOne(it => it.PurchaseOrder)
            .WithMany()
            .HasForeignKey(it => it.PurchaseOrderId)
            .OnDelete(DeleteBehavior.SetNull);

        // Quan hệ với InventoryBatch
        builder.HasOne(it => it.InventoryBatch)
            .WithMany()
            .HasForeignKey(it => it.InventoryBatchId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}