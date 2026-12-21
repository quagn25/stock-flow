using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Persistence;
using StockFlow.IntegrationTests;

namespace StockFlow.IntegrationTests.Auth;

public class RbacAuthorizationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    private HttpClient CreateClientWithRole(string role)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        return client;
    }

    [Theory]
    [InlineData("GET", "/api/products/export-excel")]
    [InlineData("GET", "/api/products/import-template")]
    [InlineData("POST", "/api/products/import-excel")]
    [InlineData("POST", "/api/products")]
    [InlineData("POST", "/api/categories")]
    [InlineData("GET", "/api/reports/revenue")]
    [InlineData("GET", "/api/reports/xnt-summary")]
    [InlineData("GET", "/api/admin/dashboard/metrics")]
    [InlineData("GET", "/api/inventory/export-excel")]
    [InlineData("PATCH", "/api/inventory/1/minimum-stock")]
    [InlineData("POST", "/api/inventory/adjustments")]
    [InlineData("DELETE", "/api/admin/reviews/1")]
    public async Task Staff_CannotAccessAdminOnlyEndpoints(string method, string url)
    {
        var client = CreateClientWithRole("Staff");
        var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (url.EndsWith("/import-excel", StringComparison.OrdinalIgnoreCase))
        {
            var form = new MultipartFormDataContent();
            form.Add(new ByteArrayContent([1, 2, 3]), "file", "test.xlsx");
            request.Content = form;
        }
        else if (method is "POST" or "PATCH" or "PUT")
        {
            request.Content = JsonContent.Create(new { });
        }

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Staff_CanAccessStaffDashboardSummary_WithoutFinancialFields()
    {
        var client = CreateClientWithRole("Staff");

        var response = await client.GetAsync("/api/staff/dashboard/summary");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        var root = doc.RootElement;

        Assert.True(root.TryGetProperty("pendingOrders", out _));
        Assert.True(root.TryGetProperty("processingOrders", out _));
        Assert.True(root.TryGetProperty("lowStockProducts", out _));
        Assert.True(root.TryGetProperty("completedOrdersToday", out _));
        Assert.False(root.TryGetProperty("totalRevenue", out _));
        Assert.False(root.TryGetProperty("currentInventoryValue", out _));
        Assert.False(root.TryGetProperty("periodGrossProfit", out _));
    }

    [Fact]
    public async Task Staff_GetsZeroCostPrice_OnProductsList()
    {
        var adminClient = CreateClientWithRole("Admin");
        var staffClient = CreateClientWithRole("Staff");

        var catRes = await adminClient.PostAsJsonAsync("/api/categories", new { name = $"RbacCat-{Guid.NewGuid():N}", description = "test" });
        catRes.EnsureSuccessStatusCode();
        var catJson = JsonDocument.Parse(await catRes.Content.ReadAsStringAsync());
        var catId = catJson.RootElement.GetProperty("id").GetInt32();

        var sku = $"RBAC-{Guid.NewGuid():N}"[..16];
        var prodRes = await adminClient.PostAsJsonAsync("/api/products", new
        {
            sku,
            name = "SP Kiểm tra ẩn giá vốn",
            sellingPrice = 50000m,
            costPrice = 30000m,
            categoryId = catId
        });
        prodRes.EnsureSuccessStatusCode();

        var staffRes = await staffClient.GetAsync($"/api/products?search={sku}");
        staffRes.EnsureSuccessStatusCode();
        var staffArr = JsonDocument.Parse(await staffRes.Content.ReadAsStringAsync()).RootElement;
        var staffItem = staffArr.EnumerateArray().First(x => x.GetProperty("sku").GetString() == sku.ToUpperInvariant());
        Assert.Equal(0m, staffItem.GetProperty("costPrice").GetDecimal());

        var adminRes = await adminClient.GetAsync($"/api/products?search={sku}");
        adminRes.EnsureSuccessStatusCode();
        var adminArr = JsonDocument.Parse(await adminRes.Content.ReadAsStringAsync()).RootElement;
        var adminItem = adminArr.EnumerateArray().First(x => x.GetProperty("sku").GetString() == sku.ToUpperInvariant());
        Assert.Equal(30000m, adminItem.GetProperty("costPrice").GetDecimal());
    }

    [Theory]
    [InlineData("GET", "/api/inventory")]
    [InlineData("GET", "/api/inventory/1")]
    [InlineData("GET", "/api/inventory/transactions")]
    [InlineData("GET", "/api/inventory/alerts/low-stock")]
    [InlineData("GET", "/api/inventory/batches")]
    [InlineData("GET", "/api/inventory/batches/expiring")]
    public async Task Customer_CannotAccess_InventoryAndTransactions_Returns403(string method, string url)
    {
        var client = CreateClientWithRole("Customer");
        var request = new HttpRequestMessage(new HttpMethod(method), url);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("POST", "/api/inventory/batches")]
    [InlineData("PUT", "/api/purchaseorders/1")]
    [InlineData("POST", "/api/purchaseorders/1/confirm")]
    [InlineData("POST", "/api/purchaseorders/1/cancel")]
    [InlineData("POST", "/api/purchaseorders/1/receive")]
    public async Task Staff_CannotExecuteAdminOnly_BatchAndPurchaseOrderMutations_Returns403(string method, string url)
    {
        var client = CreateClientWithRole("Staff");
        var request = new HttpRequestMessage(new HttpMethod(method), url)
        {
            Content = JsonContent.Create(new { })
        };

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Staff_GetsZeroUnitCost_OnInventoryBatches()
    {
        var adminClient = CreateClientWithRole("Admin");
        var staffClient = CreateClientWithRole("Staff");

        var catRes = await adminClient.PostAsJsonAsync("/api/categories", new { name = $"BatchCat-{Guid.NewGuid():N}", description = "test" });
        catRes.EnsureSuccessStatusCode();
        var catId = JsonDocument.Parse(await catRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt32();

        var sku = $"BAT-{Guid.NewGuid():N}"[..16];
        var prodRes = await adminClient.PostAsJsonAsync("/api/products", new
        {
            sku,
            name = "SP Kiểm tra ẩn giá vốn lô",
            sellingPrice = 40000m,
            costPrice = 25000m,
            categoryId = catId
        });
        prodRes.EnsureSuccessStatusCode();
        var prodId = JsonDocument.Parse(await prodRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt32();

        var batchNumber = $"LOT-{Guid.NewGuid():N}"[..14];
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var batch = new InventoryBatch(prodId, batchNumber, 10, 22500m, null, DateTime.UtcNow.AddDays(15));
            typeof(InventoryBatch).GetProperty("Version")?.SetValue(batch, new byte[] { 1, 2, 3, 4, 5, 6, 7, 8 });
            db.InventoryBatches.Add(batch);
            await db.SaveChangesAsync();
        }

        var staffRes = await staffClient.GetAsync($"/api/inventory/batches?productId={prodId}");
        staffRes.EnsureSuccessStatusCode();
        var staffArr = JsonDocument.Parse(await staffRes.Content.ReadAsStringAsync()).RootElement;
        Assert.True(staffArr.GetArrayLength() > 0);
        Assert.Equal(0m, staffArr[0].GetProperty("unitCost").GetDecimal());

        var adminRes = await adminClient.GetAsync($"/api/inventory/batches?productId={prodId}");
        adminRes.EnsureSuccessStatusCode();
        var adminArr = JsonDocument.Parse(await adminRes.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(22500m, adminArr[0].GetProperty("unitCost").GetDecimal());
    }

    [Fact]
    public async Task Staff_GetsZeroUnitCost_AndTotalAmount_OnPurchaseOrders()
    {
        var adminClient = CreateClientWithRole("Admin");
        var staffClient = CreateClientWithRole("Staff");

        var catRes = await adminClient.PostAsJsonAsync("/api/categories", new { name = $"PoCat-{Guid.NewGuid():N}", description = "test" });
        catRes.EnsureSuccessStatusCode();
        var catId = JsonDocument.Parse(await catRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt32();

        var supRes = await adminClient.PostAsJsonAsync("/api/suppliers", new
        {
            supplierCode = $"SUP-{Guid.NewGuid():N}"[..14],
            name = $"NCC-{Guid.NewGuid():N}"[..16],
            contactName = "Test",
            phone = "0901234567",
            email = $"ncc-{Guid.NewGuid():N}@test.local",
            address = "HCM"
        });
        supRes.EnsureSuccessStatusCode();
        var supId = JsonDocument.Parse(await supRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt32();

        var sku = $"PO-{Guid.NewGuid():N}"[..16];
        var prodRes = await adminClient.PostAsJsonAsync("/api/products", new
        {
            sku,
            name = "SP Kiểm tra ẩn giá PO",
            sellingPrice = 50000m,
            costPrice = 30000m,
            categoryId = catId
        });
        prodRes.EnsureSuccessStatusCode();
        var prodId = JsonDocument.Parse(await prodRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt32();

        var poRes = await adminClient.PostAsJsonAsync("/api/purchaseorders", new
        {
            supplierId = supId,
            items = new[] { new { productId = prodId, quantity = 5, unitCost = 28000m } }
        });
        poRes.EnsureSuccessStatusCode();
        var poId = JsonDocument.Parse(await poRes.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetInt64();

        var staffRes = await staffClient.GetAsync($"/api/purchaseorders/{poId}");
        staffRes.EnsureSuccessStatusCode();
        var staffPo = JsonDocument.Parse(await staffRes.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(0m, staffPo.GetProperty("totalAmount").GetDecimal());
        Assert.Equal(0m, staffPo.GetProperty("items")[0].GetProperty("unitCost").GetDecimal());
        Assert.Equal(0m, staffPo.GetProperty("items")[0].GetProperty("subTotal").GetDecimal());

        var adminRes = await adminClient.GetAsync($"/api/purchaseorders/{poId}");
        adminRes.EnsureSuccessStatusCode();
        var adminPo = JsonDocument.Parse(await adminRes.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(140000m, adminPo.GetProperty("totalAmount").GetDecimal());
    }
}
