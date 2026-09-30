using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class CustomerAddressConfiguration : IEntityTypeConfiguration<CustomerAddress>
{
    public void Configure(EntityTypeBuilder<CustomerAddress> builder)
    {
        builder.ToTable("Customer_Addresses");

        // Khóa chính
        builder.HasKey(ca => ca.Id);

        // Thuộc tính
        builder.Property(ca => ca.RecipientName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(ca => ca.Phone)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(ca => ca.AddressLine)
            .IsRequired()
            .HasMaxLength(250);

        builder.Property(ca => ca.Ward)
            .HasMaxLength(100);

        builder.Property(ca => ca.District)
            .HasMaxLength(100);

        builder.Property(ca => ca.Province)
            .HasMaxLength(100);

        builder.Property(ca => ca.IsDefault)
            .HasDefaultValue(false);

        // Quan hệ 1-N với Customer
        builder.HasOne(ca => ca.Customer)
            .WithMany(c => c.CustomerAddresses)
            .HasForeignKey(ca => ca.CustomerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}