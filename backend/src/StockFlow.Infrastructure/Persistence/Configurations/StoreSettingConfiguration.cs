using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class StoreSettingConfiguration : IEntityTypeConfiguration<StoreSetting>
{
    public void Configure(EntityTypeBuilder<StoreSetting> builder)
    {
        builder.ToTable("Store_Settings");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.StoreName).IsRequired().HasMaxLength(150);
        builder.Property(s => s.Slogan).HasMaxLength(255);
        builder.Property(s => s.Hotline).HasMaxLength(100);
        builder.Property(s => s.Email).HasMaxLength(150);
        builder.Property(s => s.Address).HasMaxLength(300);
        builder.Property(s => s.ReceiptFooter).HasMaxLength(300);
        builder.Property(s => s.ReturnPolicy).HasMaxLength(500);
        builder.Property(s => s.BankCode).IsRequired().HasMaxLength(20);
        builder.Property(s => s.BankName).IsRequired().HasMaxLength(120);
        builder.Property(s => s.BankAccount).IsRequired().HasMaxLength(50);
        builder.Property(s => s.BankOwner).IsRequired().HasMaxLength(150);
    }
}
