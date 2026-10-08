using Microsoft.Extensions.DependencyInjection;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.IntegrationTests.Orders;

public class OrderInventoryIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public OrderInventoryIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task ConfirmOrder_DecreasesInventoryAndCreatesTransaction()
    {
        // Arrange
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var orderService = scope.ServiceProvider.GetRequiredService<IOrderService>();

        // Create Customer
        var customer = new Customer(Guid.NewGuid(), "Test Customer", "test@example.com", "123", "Address");
        db.Customers.Add(customer);
        await db.SaveChangesAsync();

        // Create Category & Product
        var category = new Category("Test Category");
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        var product = new Product("Test Product", "SKU123", 100, 100, category.Id);
        db.Products.Add(product);
        await db.SaveChangesAsync();

        // Create Inventory with initial stock
        var inventory = new DomainInventory(product.Id);
        inventory.AddStock(20);
        typeof(DomainInventory).GetProperty("Version")?.SetValue(inventory, new byte[] { 1, 2, 3, 4, 5, 6, 7, 8 });
        db.Inventories.Add(inventory);
        await db.SaveChangesAsync();

        // Create Order
        var order = new Order("ORD-TEST", customer.Id, "Recipient", "Phone", "Address");
        order.AddItem(product.Id, 5, 100);
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var adminUserId = Guid.NewGuid();

        // Act
        var result = await orderService.UpdateOrderStatusAsync(order.Id, OrderStatus.Confirmed, adminUserId);

        // Assert
        Assert.True(result.IsSuccess);

        // Verify Inventory
        var updatedInventory = await db.Inventories.FindAsync(inventory.Id);
        Assert.NotNull(updatedInventory);
        Assert.Equal(15, updatedInventory.Quantity); // 20 - 5

        // Verify Transaction
        var transaction = db.InventoryTransactions.FirstOrDefault(t => t.OrderId == order.Id);
        Assert.NotNull(transaction);
        Assert.Equal(product.Id, transaction.ProductId);
        Assert.Equal(TransactionType.Sale, transaction.Type);
        Assert.Equal(-5, transaction.QuantityChange);
        Assert.Equal(15, transaction.QuantityAfter);
        Assert.Equal(adminUserId, transaction.CreatedByUserId);
    }
}
