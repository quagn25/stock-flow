using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("Payments");

        // Khóa chính
        builder.HasKey(p => p.Id);

        // Thuộc tính & Chuyển đổi Enum thành String trong DB
        builder.Property(p => p.Method)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(p => p.Status)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsConcurrencyToken()
            .IsRequired();

        builder.Property(p => p.TransactionCode)
            .HasMaxLength(100);

        builder.Property(p => p.FailureReason)
            .HasMaxLength(500);

        builder.Property(p => p.RefundReference)
            .HasMaxLength(100);

        builder.Property(p => p.Amount)
            .HasPrecision(18, 2)
            .IsRequired();

        // Indexes
        builder.HasIndex(p => p.OrderId)
            .IsUnique();

        builder.HasIndex(p => p.TransactionCode);
        builder.HasIndex(p => p.Status);
        builder.HasIndex(p => p.Method);
        builder.HasIndex(p => p.PaidAt);
        builder.HasIndex(p => p.CreatedAt);

        // Quan hệ 1-1 với Order
        builder.HasOne(p => p.Order)
            .WithOne(o => o.Payment)
            .HasForeignKey<Payment>(p => p.OrderId)
            .OnDelete(DeleteBehavior.Restrict);

        // Quan hệ 1-N với PaymentEvent
        builder.HasMany(p => p.Events)
            .WithOne(e => e.Payment)
            .HasForeignKey(e => e.PaymentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
