using StockFlow.Application.Features.Categories.DTOs;
using StockFlow.Application.Features.Categories.Validators;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Categories;

[Trait("Feature", "Catalog")]
public class CategoryValidatorTests
{
    private readonly CreateCategoryValidator _createValidator;
    private readonly UpdateCategoryValidator _updateValidator;

    public CategoryValidatorTests()
    {
        _createValidator = new CreateCategoryValidator();
        _updateValidator = new UpdateCategoryValidator();
    }

    [Fact]
    public void ValidateCreate_EmptyName_ReturnsInvalid()
    {
        var model = new CreateCategoryRequest("", "Description");
        var result = _createValidator.Validate(model);
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Name");
    }

    [Fact]
    public void ValidateCreate_NameExceedsLength_ReturnsInvalid()
    {
        var model = new CreateCategoryRequest(new string('a', 256), "Description");
        var result = _createValidator.Validate(model);
        Assert.False(result.IsValid);
    }

    [Fact]
    public void ValidateCreate_ValidRequest_ReturnsValid()
    {
        var model = new CreateCategoryRequest("Valid Name", "Description");
        var result = _createValidator.Validate(model);
        Assert.True(result.IsValid);
    }

    [Fact]
    public void ValidateUpdate_EmptyName_ReturnsInvalid()
    {
        var model = new UpdateCategoryRequest("", "Description");
        var result = _updateValidator.Validate(model);
        Assert.False(result.IsValid);
    }
}
