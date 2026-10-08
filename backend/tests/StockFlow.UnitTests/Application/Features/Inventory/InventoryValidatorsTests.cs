using FluentValidation.TestHelper;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory.Validators;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Inventory;

[Trait("Feature", "Inventory")]
public class InventoryValidatorsTests
{
    private readonly AdjustInventoryRequestValidator _adjustValidator = new();
    private readonly ManualIssueRequestValidator _manualIssueValidator = new();
    private readonly StocktakeRequestValidator _stocktakeValidator = new();

    [Fact]
    public void AdjustInventoryRequestValidator_ValidRequest_NoErrors()
    {
        var request = new AdjustInventoryRequest { ProductId = 1, QuantityChange = 10, Note = "Test" };
        var result = _adjustValidator.TestValidate(request);
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void AdjustInventoryRequestValidator_ZeroQuantity_HasError()
    {
        var request = new AdjustInventoryRequest { ProductId = 1, QuantityChange = 0, Note = "Test" };
        var result = _adjustValidator.TestValidate(request);
        result.ShouldHaveValidationErrorFor(x => x.QuantityChange);
    }

    [Fact]
    public void AdjustInventoryRequestValidator_EmptyNote_HasError()
    {
        var request = new AdjustInventoryRequest { ProductId = 1, QuantityChange = 10, Note = "" };
        var result = _adjustValidator.TestValidate(request);
        result.ShouldHaveValidationErrorFor(x => x.Note);
    }

    [Fact]
    public void ManualIssueRequestValidator_ValidRequest_NoErrors()
    {
        var request = new ManualIssueRequest { ProductId = 1, Quantity = 5, Note = "Test" };
        var result = _manualIssueValidator.TestValidate(request);
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void ManualIssueRequestValidator_ZeroQuantity_HasError()
    {
        var request = new ManualIssueRequest { ProductId = 1, Quantity = 0, Note = "Test" };
        var result = _manualIssueValidator.TestValidate(request);
        result.ShouldHaveValidationErrorFor(x => x.Quantity);
    }

    [Fact]
    public void StocktakeRequestValidator_ValidRequest_NoErrors()
    {
        var request = new StocktakeRequest { ProductId = 1, CountedQuantity = 5, Note = "Test" };
        var result = _stocktakeValidator.TestValidate(request);
        result.ShouldNotHaveAnyValidationErrors();
    }

    [Fact]
    public void StocktakeRequestValidator_NegativeCountedQuantity_HasError()
    {
        var request = new StocktakeRequest { ProductId = 1, CountedQuantity = -1, Note = "Test" };
        var result = _stocktakeValidator.TestValidate(request);
        result.ShouldHaveValidationErrorFor(x => x.CountedQuantity);
    }
}
