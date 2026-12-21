using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.ToTable("Orders");

        // Khóa chính (kế thừa từ BaseEntity<int>)
        builder.HasKey(o => o.Id);

        // Thuộc tính
        builder.Property(o => o.OrderCode)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(o => o.Status)
            .HasConversion<string>() // Lưu dạng String ("Pending", "Confirmed"...) vào DB
            .HasMaxLength(30)
            .IsConcurrencyToken()
            .IsRequired();

        // Cấu hình kiểu dữ liệu tiền tệ decimal(18,2)
        builder.Property(o => o.SubTotal).HasPrecision(18, 2).IsRequired();
        builder.Property(o => o.ShippingFee).HasPrecision(18, 2).IsRequired();
        builder.Property(o => o.DiscountAmount).HasPrecision(18, 2).IsRequired();
        builder.Property(o => o.TotalAmount).HasPrecision(18, 2).IsRequired();
        builder.Property(o => o.CouponCode).HasMaxLength(50);
        builder.Property(o => o.IdempotencyKey).HasMaxLength(64);

        // Snapshot thông tin địa chỉ
        builder.Property(o => o.RecipientName).IsRequired().HasMaxLength(100);
        builder.Property(o => o.RecipientPhone).IsRequired().HasMaxLength(20);
        builder.Property(o => o.ShippingAddress).IsRequired().HasMaxLength(300);

        // Thông tin vận chuyển (Giai đoạn 2)
        builder.Property(o => o.CarrierName).HasMaxLength(100);
        builder.Property(o => o.TrackingCode).HasMaxLength(100);
        builder.Property(o => o.ShippingNotes).HasMaxLength(500);

        // Indexes
        builder.HasIndex(o => o.OrderCode).IsUnique();
        builder.HasIndex(o => o.IdempotencyKey).IsUnique();
        builder.HasIndex(o => o.CustomerId);
        builder.HasIndex(o => o.Status);
        builder.HasIndex(o => o.TrackingCode);
        builder.HasIndex(o => o.CreatedAt);

        // Quan hệ 1-N với Customer
        builder.HasOne(o => o.Customer)
            .WithMany(c => c.Orders)
            .HasForeignKey(o => o.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
