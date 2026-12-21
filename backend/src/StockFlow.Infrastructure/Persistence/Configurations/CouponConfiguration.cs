using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class CouponConfiguration : IEntityTypeConfiguration<Coupon>
{
    public void Configure(EntityTypeBuilder<Coupon> builder)
    {
        builder.ToTable("Coupons");

        builder.HasKey(c => c.Id);

        builder.Property(c => c.Code)
            .IsRequired()
            .HasMaxLength(50);

        builder.HasIndex(c => c.Code)
            .IsUnique();

        builder.Property(c => c.Description)
            .HasMaxLength(255);

        builder.Property(c => c.DiscountType)
            .IsRequired();

        builder.Property(c => c.DiscountValue)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(c => c.MaxDiscountAmount)
            .HasPrecision(18, 2);

        builder.Property(c => c.MinOrderAmount)
            .HasPrecision(18, 2);

        builder.Property(c => c.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(c => c.TimesUsed)
            .IsRequired()
            .IsConcurrencyToken()
            .HasDefaultValue(0);
    }
}
