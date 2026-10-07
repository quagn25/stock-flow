using System.Net;
using System.Net.Http.Json;
using StockFlow.Application.Features.Categories.DTOs;
using Xunit;

namespace StockFlow.IntegrationTests.Categories;

[Trait("Feature", "Catalog")]
public class CategoriesEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public CategoriesEndpointsTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task CreateCategory_ValidRequest_Returns201Created()
    {
        var request = new CreateCategoryRequest($"Dien thoai {Guid.NewGuid()}", "Desc");
        var response = await _client.PostAsJsonAsync("/api/Categories", request);
        
        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<CategoryDto>();
        Assert.NotNull(result);
        Assert.Equal(request.Name, result.Name);
        Assert.True(result.Id > 0);
    }

    [Fact]
    public async Task CreateCategory_DuplicateName_Returns400BadRequest()
    {
        var name = $"Trùng lặp {Guid.NewGuid()}";
        var request = new CreateCategoryRequest(name, "Desc");
        
        // Tạo lần 1
        await _client.PostAsJsonAsync("/api/Categories", request);
        
        // Tạo lần 2
        var response = await _client.PostAsJsonAsync("/api/Categories", request);
        
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var content = await response.Content.ReadAsStringAsync();
        Assert.Contains("Category.NameExists", content);
    }

    [Fact]
    public async Task GetAllCategories_ValidRequest_Returns200Ok()
    {
        // Add a category first to ensure list is not empty
        var request = new CreateCategoryRequest($"List Test {Guid.NewGuid()}", "Desc");
        await _client.PostAsJsonAsync("/api/Categories", request);

        var response = await _client.GetAsync("/api/Categories");
        response.EnsureSuccessStatusCode();
        
        var list = await response.Content.ReadFromJsonAsync<List<CategoryDto>>();
        Assert.NotNull(list);
        Assert.NotEmpty(list);
    }
}
