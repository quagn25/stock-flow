using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Validators;
using Xunit;

namespace StockFlow.UnitTests.Application.Validators;

public class CustomerAddressValidatorTests
{
    private readonly CreateCustomerAddressValidator _createValidator = new();
    private readonly UpdateCustomerAddressValidator _updateValidator = new();

    [Fact]
    public void CreateValidator_AcceptsValidTwoLevelAddress_WithEmptyDistrict()
    {
        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "Bùi Văn Quân",
            Phone = "0386260806",
            AddressLine = "Số 1, đường 396",
            Ward = "Khúc Thừa Dụ",
            District = string.Empty,
            Province = "TP. Hồ Chí Minh",
            IsDefault = true
        };

        var result = _createValidator.Validate(request);

        Assert.True(result.IsValid, string.Join("; ", result.Errors.Select(e => $"{e.PropertyName}: {e.ErrorMessage}")));
    }

    [Fact]
    public void CreateValidator_AcceptsValidThreeLevelAddress_WithDistrict()
    {
        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "Nguyễn Văn An",
            Phone = "0901234567",
            AddressLine = "123 Lê Lợi",
            Ward = "Bến Nghé",
            District = "Quận 1",
            Province = "TP. Hồ Chí Minh"
        };

        var result = _createValidator.Validate(request);

        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("12345")]
    [InlineData("0186260806")]
    [InlineData("038626080")]
    [InlineData("03862608066")]
    public void CreateValidator_RejectsInvalidPhone(string phone)
    {
        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "Bùi Văn Quân",
            Phone = phone,
            AddressLine = "Số 1, đường 396",
            Ward = "Khúc Thừa Dụ",
            District = string.Empty,
            Province = "TP. Hồ Chí Minh"
        };

        var result = _createValidator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.Phone));
    }

    [Fact]
    public void CreateValidator_RejectsMissingRequiredFields()
    {
        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "",
            Phone = "",
            AddressLine = "",
            Ward = "",
            District = "",
            Province = ""
        };

        var result = _createValidator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.RecipientName));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.Phone));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.AddressLine));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.Ward));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.Province));
        Assert.DoesNotContain(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.District));
    }

    [Fact]
    public void CreateValidator_RejectsDistrictLongerThan50Chars()
    {
        var request = new CreateCustomerAddressRequest
        {
            RecipientName = "Bùi Văn Quân",
            Phone = "0386260806",
            AddressLine = "Số 1, đường 396",
            Ward = "Khúc Thừa Dụ",
            District = new string('a', 51),
            Province = "TP. Hồ Chí Minh"
        };

        var result = _createValidator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateCustomerAddressRequest.District));
    }

    [Fact]
    public void UpdateValidator_AcceptsValidTwoLevelAddress_WithEmptyDistrict()
    {
        var request = new UpdateCustomerAddressRequest
        {
            RecipientName = "Bùi Văn Quân",
            Phone = "0386260806",
            AddressLine = "Số 1, đường 396",
            Ward = "Khúc Thừa Dụ",
            District = string.Empty,
            Province = "TP. Hồ Chí Minh"
        };

        var result = _updateValidator.Validate(request);

        Assert.True(result.IsValid, string.Join("; ", result.Errors.Select(e => $"{e.PropertyName}: {e.ErrorMessage}")));
    }
}
