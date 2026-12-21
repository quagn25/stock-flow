using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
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
}
