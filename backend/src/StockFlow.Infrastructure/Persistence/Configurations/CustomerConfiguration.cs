using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> builder)
    {
        builder.ToTable("Customers");

        // Khóa chính (Kế thừa từ BaseEntity<int>)
        builder.HasKey(c => c.Id);

        // Thuộc tính
        builder.Property(c => c.CustomerCode)
            .IsRequired()
            .HasMaxLength(50);

        // Unique Index cho mã khách hàng
        builder.HasIndex(c => c.CustomerCode)
            .IsUnique();

        // Quan hệ 1-1 với User (Model Identity nằm ở Infrastructure/Identity)
        builder.HasOne<User>()
            .WithOne()
            .HasForeignKey<Customer>(c => c.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}