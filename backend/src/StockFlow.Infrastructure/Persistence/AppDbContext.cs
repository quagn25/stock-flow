using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence
{
    public class AppDbContext : IdentityDbContext<User, Role, Guid,
        IdentityUserClaim<Guid>, UserRole, IdentityUserLogin<Guid>,
        IdentityRoleClaim<Guid>, IdentityUserToken<Guid>>,
        IUnitOfWork
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        // --- KHAI BÁO CÁC BẢNG CỦA TẦNG DOMAIN ---
        public DbSet<Category> Categories => Set<Category>();
        public DbSet<Product> Products => Set<Product>();
        public DbSet<Customer> Customers => Set<Customer>();
        public DbSet<CustomerAddress> CustomerAddresses => Set<CustomerAddress>();
        public DbSet<Inventory> Inventories => Set<Inventory>();
        public DbSet<InventoryBatch> InventoryBatches => Set<InventoryBatch>();
        public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();
        public DbSet<Order> Orders => Set<Order>();
        public DbSet<OrderItem> OrderItems => Set<OrderItem>();
        public DbSet<Payment> Payments => Set<Payment>();
        public DbSet<PaymentEvent> PaymentEvents => Set<PaymentEvent>();
        public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
        public DbSet<PurchaseOrderItem> PurchaseOrderItems => Set<PurchaseOrderItem>();
        public DbSet<Supplier> Suppliers => Set<Supplier>();
        public DbSet<SupplierProduct> SupplierProducts => Set<SupplierProduct>();
        public DbSet<UserRefreshToken> UserRefreshTokens => Set<UserRefreshToken>();
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<ProductReview> ProductReviews => Set<ProductReview>();
        public DbSet<Coupon> Coupons => Set<Coupon>();
        public DbSet<StoreSetting> StoreSettings => Set<StoreSetting>();

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);
            builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        }

        // Unit of Work Pattern
        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            foreach (var entry in ChangeTracker.Entries<BaseEntity<int>>()
                .Where(e => e.State == EntityState.Modified))
            {
                entry.Property(e => e.UpdatedAt).CurrentValue = DateTime.UtcNow;
            }

            foreach (var entry in ChangeTracker.Entries<BaseEntity<long>>()
                .Where(e => e.State == EntityState.Modified))
            {
                entry.Property(e => e.UpdatedAt).CurrentValue = DateTime.UtcNow;
            }

            // Entities dùng Guid làm Id (nếu sau này có)
            foreach (var entry in ChangeTracker.Entries<BaseEntity<Guid>>()
                .Where(e => e.State == EntityState.Modified))
            {
                entry.Property(e => e.UpdatedAt).CurrentValue = DateTime.UtcNow;
            }

            // Gọi SaveChanges thật sự của EF Core
            return await base.SaveChangesAsync(cancellationToken);
        }

        public async Task<T> ExecuteInTransactionAsync<T>(
            Func<CancellationToken, Task<T>> action,
            CancellationToken cancellationToken = default)
        {
            if (!Database.IsRelational() || Database.CurrentTransaction != null)
            {
                return await action(cancellationToken);
            }

            var strategy = Database.CreateExecutionStrategy();
            return await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await Database.BeginTransactionAsync(cancellationToken);
                try
                {
                    var result = await action(cancellationToken);
                    await transaction.CommitAsync(cancellationToken);
                    return result;
                }
                catch
                {
                    await transaction.RollbackAsync(cancellationToken);
                    throw;
                }
            });
        }
    }
}