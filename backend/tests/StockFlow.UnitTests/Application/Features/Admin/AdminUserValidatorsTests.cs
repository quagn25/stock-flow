using StockFlow.Application.Features.Admin.DTOs;
using StockFlow.Application.Features.Admin.Validators;

namespace StockFlow.UnitTests.Application.Features.Admin;

public class AdminUserValidatorsTests
{
    private readonly AdminUserListQueryValidator _queryValidator = new();
    private readonly UpdateAdminUserProfileRequestValidator _profileValidator = new();
    private readonly UpdateAdminUserLockoutRequestValidator _lockoutValidator = new();
    private readonly UpdateAdminUserRoleRequestValidator _roleValidator = new();

    [Fact]
    public void QueryValidator_DefaultValues_ShouldBeValid()
    {
        var result = _queryValidator.Validate(new AdminUserListQuery());
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void QueryValidator_InvalidPage_ShouldFail(int page)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { Page = page });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.Page));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(101)]
    public void QueryValidator_InvalidPageSize_ShouldFail(int pageSize)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { PageSize = pageSize });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.PageSize));
    }

    [Theory]
    [InlineData("email")]
    [InlineData("updatedAt")]
    [InlineData("")]
    public void QueryValidator_InvalidSortBy_ShouldFail(string sortBy)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { SortBy = sortBy });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.SortBy));
    }

    [Theory]
    [InlineData("createdAt")]
    [InlineData("fullName")]
    [InlineData("FULLNAME")]
    public void QueryValidator_ValidSortBy_ShouldPass(string sortBy)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { SortBy = sortBy });
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("up")]
    [InlineData("descending")]
    [InlineData("")]
    public void QueryValidator_InvalidSortDirection_ShouldFail(string direction)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { SortDirection = direction });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.SortDirection));
    }

    [Theory]
    [InlineData("asc")]
    [InlineData("desc")]
    [InlineData("ASC")]
    public void QueryValidator_ValidSortDirection_ShouldPass(string direction)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { SortDirection = direction });
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("Admin")]
    [InlineData("Staff")]
    [InlineData("Customer")]
    [InlineData("staff")]
    [InlineData(null)]
    [InlineData("")]
    public void QueryValidator_ValidRole_ShouldPass(string? role)
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { Role = role });
        Assert.True(result.IsValid);
    }

    [Fact]
    public void QueryValidator_InvalidRole_ShouldFail()
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { Role = "SuperAdmin" });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.Role));
    }

    [Fact]
    public void QueryValidator_SearchTooLong_ShouldFail()
    {
        var result = _queryValidator.Validate(new AdminUserListQuery { Search = new string('a', 101) });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(AdminUserListQuery.Search));
    }

    [Theory]
    [InlineData("Nguyễn Văn A", null)]
    [InlineData("Nguyễn Văn A", "")]
    [InlineData("Nguyễn Văn A", "   ")]
    [InlineData("Nguyễn Văn A", "0312345678")]
    [InlineData("Nguyễn Văn A", "0512345678")]
    [InlineData("Nguyễn Văn A", "0712345678")]
    [InlineData("Nguyễn Văn A", "0812345678")]
    [InlineData("Nguyễn Văn A", "0912345678")]
    [InlineData("  Trần Thị B  ", " 0987654321 ")]
    public void ProfileValidator_ValidRequest_ShouldPass(string fullName, string? phoneNumber)
    {
        var result = _profileValidator.Validate(new UpdateAdminUserProfileRequest(fullName, phoneNumber));
        Assert.True(result.IsValid);
    }

    [Fact]
    public void ProfileValidator_FullNameWithSurroundingSpacesLength100Trimmed_ShouldPass()
    {
        var name = "  " + new string('a', 100) + "  ";
        var result = _profileValidator.Validate(new UpdateAdminUserProfileRequest(name, null));
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void ProfileValidator_EmptyOrWhitespaceFullName_ShouldFail(string? fullName)
    {
        var result = _profileValidator.Validate(new UpdateAdminUserProfileRequest(fullName!, null));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateAdminUserProfileRequest.FullName));
    }

    [Fact]
    public void ProfileValidator_FullNameExceeds100Chars_ShouldFail()
    {
        var name = new string('a', 101);
        var result = _profileValidator.Validate(new UpdateAdminUserProfileRequest(name, null));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateAdminUserProfileRequest.FullName));
    }

    [Theory]
    [InlineData("0112345678")]
    [InlineData("0212345678")]
    [InlineData("0412345678")]
    [InlineData("0612345678")]
    [InlineData("091234567")]
    [InlineData("09123456789")]
    [InlineData("+84912345678")]
    [InlineData("not-a-phone")]
    public void ProfileValidator_InvalidPhoneNumber_ShouldFail(string phoneNumber)
    {
        var result = _profileValidator.Validate(new UpdateAdminUserProfileRequest("Nguyễn Văn A", phoneNumber));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateAdminUserProfileRequest.PhoneNumber));
    }

    [Theory]
    [InlineData("lock", "15m")]
    [InlineData("lock", "1h")]
    [InlineData("lock", "24h")]
    [InlineData("lock", "permanent")]
    [InlineData("LOCK", "1H")]
    [InlineData("unlock", null)]
    [InlineData("unlock", "")]
    public void LockoutValidator_ValidRequest_ShouldPass(string action, string? duration)
    {
        var result = _lockoutValidator.Validate(new UpdateAdminUserLockoutRequest(action, duration));
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("invalid", "1h")]
    [InlineData("", "1h")]
    [InlineData("lock", null)]
    [InlineData("lock", "")]
    [InlineData("lock", "2h")]
    [InlineData("unlock", "15m")]
    public void LockoutValidator_InvalidRequest_ShouldFail(string action, string? duration)
    {
        var result = _lockoutValidator.Validate(new UpdateAdminUserLockoutRequest(action, duration));
        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData("Admin")]
    [InlineData("Staff")]
    [InlineData("Customer")]
    [InlineData("staff")]
    public void RoleValidator_ValidRole_ShouldPass(string role)
    {
        var result = _roleValidator.Validate(new UpdateAdminUserRoleRequest(role));
        Assert.True(result.IsValid);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("SuperAdmin")]
    public void RoleValidator_InvalidRole_ShouldFail(string role)
    {
        var result = _roleValidator.Validate(new UpdateAdminUserRoleRequest(role));
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateAdminUserRoleRequest.Role));
    }
}
