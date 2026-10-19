using System.Net;
using System.Net.Http.Json;
using StockFlow.Application.Features.Reports.DTOs;
using Xunit;

namespace StockFlow.IntegrationTests.Reports;

[Trait("Feature", "Reports")]
public class ReportsEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public ReportsEndpointsTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetRevenue_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/revenue?groupBy=Day");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<RevenueReportDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.DataPoints);
    }

    [Fact]
    public async Task GetSalesOverview_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/sales-overview");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<SalesOverviewDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.StatusBreakdown);
    }

    [Fact]
    public async Task GetTopProducts_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/top-products?top=5");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<TopProductsReportDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.Products);
    }

    [Fact]
    public async Task GetInventoryStatus_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/inventory-status");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<InventoryReportDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.Items);
    }

    [Fact]
    public async Task GetPurchaseSummary_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/purchase-summary");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<PurchaseSummaryDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.BySupplier);
    }

    [Fact]
    public async Task GetPaymentBreakdown_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/payment-breakdown");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<PaymentBreakdownDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.ByMethod);
        Assert.NotNull(result.ByStatus);
    }

    [Fact]
    public async Task GetCustomerInsights_AsAdmin_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/reports/customer-insights?top=5");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var result = await response.Content.ReadFromJsonAsync<CustomerInsightsDto>();
        Assert.NotNull(result);
        Assert.NotNull(result.TopCustomers);
    }

    [Fact]
    public async Task GetRevenue_AsCustomer_Returns403Forbidden()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/reports/revenue");
        request.Headers.Add("X-Test-Role", "Customer");

        var response = await _client.SendAsync(request);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
