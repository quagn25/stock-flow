using System.Net;
using System.Net.Http.Json;
using StockFlow.Application.Features.Inventory.DTOs;
using Xunit;

namespace StockFlow.IntegrationTests.Security;

public class WaveAIntegrationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task AdjustInventory_WithZeroQuantity_Returns400ViaFluentValidation()
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Role", "Admin");

        var response = await client.PostAsJsonAsync("/api/inventory/adjustments", new AdjustInventoryRequest
        {
            ProductId = 1,
            QuantityChange = 0,
            Note = "Zero adjustment"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
