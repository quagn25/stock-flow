using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable("Categories");
        builder.HasKey(c=>c.Id);
        builder.Property(c=>c.Name)
                .IsRequired()
                .HasMaxLength(255);
        builder.Property(c=>c.Description);
        builder.Property(c=>c.IsActive)
                .HasDefaultValue(true);
        builder.Property(c=>c.CreatedAt)
                .IsRequired();
    // Unique Index cho Tên danh mục
        builder.HasIndex(c => c.Name)
                .IsUnique();
        // Category có quan hệ 1-N với Product — explicit để tránh EF tự sinh Cascade Delete
        builder.HasMany(c => c.Products)
               .WithOne(p => p.Category)
               .HasForeignKey(p => p.CategoryId)
               .OnDelete(DeleteBehavior.Restrict);
    }
}