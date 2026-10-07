using System.Net;
using System.Net.Http.Json;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Categories.DTOs;
using Xunit;
using System.Net.Http.Headers;

namespace StockFlow.IntegrationTests.Products;

[Trait("Feature", "Catalog")]
public class ProductsEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public ProductsEndpointsTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
        // Since we injected FakeAuthHandler, we can trigger it by sending a fake Authorization header
        // ASP.NET Core will pick it up if FakeAuthScheme is the default scheme.
        // Wait, the FakeAuthScheme is added but may not be default. We'll pass the scheme "FakeAuthScheme"
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("FakeAuthScheme");
    }

    [Fact]
    public async Task CreateProduct_ValidRequest_Returns201Created()
    {
        // 1. First, create a category
        var catRequest = new CreateCategoryRequest($"Cat for prod {Guid.NewGuid()}", "Desc");
        var catResponse = await _client.PostAsJsonAsync("/api/Categories", catRequest);
        catResponse.EnsureSuccessStatusCode();
        var category = await catResponse.Content.ReadFromJsonAsync<CategoryDto>();
        Assert.NotNull(category);

        // 2. Create the product
        var sku = $"SKU-{Guid.NewGuid().ToString().Substring(0, 8)}";
        var prodRequest = new CreateProductRequest
        {
            SKU = sku,
            Name = "Test Product",
            CategoryId = category.Id,
            SellingPrice = 100,
            CostPrice = 50,
            Description = "Test Desc"
        };
        
        var response = await _client.PostAsJsonAsync("/api/Products", prodRequest);
        
        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(result);
        Assert.Equal(sku.ToUpperInvariant(), result.SKU);
        Assert.Equal(category.Id, result.CategoryId);
    }

    [Fact]
    public async Task CreateProduct_DuplicateSKU_Returns400BadRequest()
    {
        // 1. First, create a category
        var catRequest = new CreateCategoryRequest($"Cat for dup {Guid.NewGuid()}", "Desc");
        var catResponse = await _client.PostAsJsonAsync("/api/Categories", catRequest);
        catResponse.EnsureSuccessStatusCode();
        var category = await catResponse.Content.ReadFromJsonAsync<CategoryDto>();

        var sku = $"SKU-{Guid.NewGuid().ToString().Substring(0, 8)}";
        var prodRequest = new CreateProductRequest
        {
            SKU = sku,
            Name = "Test Product",
            CategoryId = category!.Id,
            SellingPrice = 100,
            CostPrice = 50
        };
        
        // 1st time
        await _client.PostAsJsonAsync("/api/Products", prodRequest);
        
        // 2nd time
        var response = await _client.PostAsJsonAsync("/api/Products", prodRequest);
        
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var content = await response.Content.ReadAsStringAsync();
        Assert.Contains("Conflict.Product.SkuExists", content);
    }

    [Fact]
    public async Task GetAllProducts_Returns200Ok()
    {
        var response = await _client.GetAsync("/api/Products");
        response.EnsureSuccessStatusCode();
        
        var list = await response.Content.ReadFromJsonAsync<List<ProductDto>>();
        Assert.NotNull(list);
    }
}
