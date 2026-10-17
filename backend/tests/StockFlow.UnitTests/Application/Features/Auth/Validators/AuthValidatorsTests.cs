using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Application.Features.Auth.Validators;

namespace StockFlow.UnitTests.Application.Features.Auth.Validators;

public class AuthValidatorsTests
{
    private readonly RegisterValidator _registerValidator = new();
    private readonly ChangePasswordValidator _changePasswordValidator = new();

    [Fact]
    public void TC_REG_04_Register_ShouldHaveError_WhenEmailIsInvalid()
    {
        // ❌ TC-REG-04: Email sai định dạng (thiếu @)
        var request = new RegisterRequest("Test", "khonggiamail", "Pass123!", "Pass123!");
        var result = _registerValidator.Validate(request);
        
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Email");
    }

    [Fact]
    public void TC_REG_05_Register_ShouldHaveError_WhenRequiredFieldsAreMissing()
    {
        // ❌ TC-REG-05: Thiếu trường bắt buộc
        var request = new RegisterRequest("", "", "", "");
        var result = _registerValidator.Validate(request);
        
        Assert.False(result.IsValid);
    }

    [Fact]
    public void TC_REG_06_Register_ShouldHaveError_WhenEmailIsWhitespace()
    {
        // ❌ TC-REG-06: Email rỗng hoặc chỉ có khoảng trắng
        var request = new RegisterRequest("Test", "   ", "Pass123!", "Pass123!");
        var result = _registerValidator.Validate(request);
        
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Email");
    }

    [Fact]
    public void TC_CPW_05_ChangePassword_ShouldHaveError_WhenNewPasswordIsSameAsCurrent()
    {
        // ❌ TC-CPW-05: Mật khẩu mới trùng mật khẩu cũ
        var request = new ChangePasswordRequest("SamePass123!", "SamePass123!", "SamePass123!");
        var result = _changePasswordValidator.Validate(request);
        
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "NewPassword" && e.ErrorMessage == "Mật khẩu mới phải khác mật khẩu hiện tại.");
    }

    [Fact]
    public void TC_REG_07_Register_ShouldHaveError_WhenAcceptTermsIsFalse()
    {
        var request = new RegisterRequest("Test", "test@example.com", "Pass123!", "Pass123!", AcceptTerms: false);
        var result = _registerValidator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "AcceptTerms");
    }

    [Fact]
    public void TC_REG_08_Register_ShouldHaveError_WhenPhoneNumberIsInvalid()
    {
        var request = new RegisterRequest("Test", "test@example.com", "Pass123!", "Pass123!", PhoneNumber: "12345678");
        var result = _registerValidator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "PhoneNumber");
    }

    [Fact]
    public void TC_REG_09_Register_ShouldBeValid_WhenPhoneNumberIsValidVietnameseNumber()
    {
        var request = new RegisterRequest("Test", "test@example.com", "Pass123!", "Pass123!", PhoneNumber: "0912345678");
        var result = _registerValidator.Validate(request);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void TC_LOG_06_LoginValidator_ShouldBeValid_WhenEmailOrPhoneIsProvided()
    {
        var loginValidator = new LoginValidator();
        var resultEmail = loginValidator.Validate(new LoginRequest("test@example.com", "Pass123!"));
        var resultPhone = loginValidator.Validate(new LoginRequest("0912345678", "Pass123!"));

        Assert.True(resultEmail.IsValid);
        Assert.True(resultPhone.IsValid);
    }

    [Fact]
    public void TC_LOG_07_LoginValidator_ShouldHaveError_WhenFieldsAreEmpty()
    {
        var loginValidator = new LoginValidator();
        var result = loginValidator.Validate(new LoginRequest("", ""));

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == "Email");
        Assert.Contains(result.Errors, e => e.PropertyName == "Password");
    }
}
