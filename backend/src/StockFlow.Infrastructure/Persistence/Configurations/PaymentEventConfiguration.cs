using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using StockFlow.Domain.Entities;

namespace StockFlow.Infrastructure.Persistence.Configurations;

public class PaymentEventConfiguration : IEntityTypeConfiguration<PaymentEvent>
{
    public void Configure(EntityTypeBuilder<PaymentEvent> builder)
    {
        builder.ToTable("PaymentEvents");

        builder.HasKey(e => e.Id);

        builder.Property(e => e.EventType)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(e => e.PreviousStatus)
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.Property(e => e.NewStatus)
            .HasConversion<string>()
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(e => e.Amount)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(e => e.ReferenceCode)
            .HasMaxLength(100);

        builder.Property(e => e.Provider)
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(e => e.PayloadHash)
            .HasMaxLength(128);

        builder.Property(e => e.FailureReason)
            .HasMaxLength(500);

        builder.Property(e => e.OccurredAt)
            .IsRequired();

        // Indexes
        builder.HasIndex(e => e.PaymentId);
        builder.HasIndex(e => e.OccurredAt);
        builder.HasIndex(e => e.ReferenceCode);
    }
}
