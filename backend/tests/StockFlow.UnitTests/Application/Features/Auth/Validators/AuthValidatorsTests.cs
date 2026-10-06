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
}
