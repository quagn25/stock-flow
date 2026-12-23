using System.Text.RegularExpressions;
using FluentValidation;
using StockFlow.Application.Features.Admin.DTOs;

namespace StockFlow.Application.Features.Admin.Validators;

public sealed class AdminUserListQueryValidator : AbstractValidator<AdminUserListQuery>
{
    private static readonly string[] AllowedSortBy = ["createdAt", "fullName"];
    private static readonly string[] AllowedSortDirections = ["asc", "desc"];
    private static readonly string[] AllowedRoles = ["Admin", "Staff", "Customer"];

    public AdminUserListQueryValidator()
    {
        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1)
            .WithMessage("Trang phải lớn hơn hoặc bằng 1.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithMessage("Số bản ghi mỗi trang phải từ 1 đến 100.");

        RuleFor(x => x.SortBy)
            .Must(sortBy => !string.IsNullOrWhiteSpace(sortBy) &&
                            AllowedSortBy.Contains(sortBy.Trim(), StringComparer.OrdinalIgnoreCase))
            .WithMessage("Trường sắp xếp không hợp lệ (chỉ chấp nhận 'createdAt' hoặc 'fullName').");

        RuleFor(x => x.SortDirection)
            .Must(direction => !string.IsNullOrWhiteSpace(direction) &&
                               AllowedSortDirections.Contains(direction.Trim(), StringComparer.OrdinalIgnoreCase))
            .WithMessage("Hướng sắp xếp không hợp lệ (chỉ chấp nhận 'asc' hoặc 'desc').");

        When(x => !string.IsNullOrWhiteSpace(x.Search), () =>
        {
            RuleFor(x => x.Search!)
                .Must(s => s.Trim().Length <= 100)
                .WithMessage("Từ khóa tìm kiếm tối đa 100 ký tự.");
        });

        When(x => !string.IsNullOrWhiteSpace(x.Role), () =>
        {
            RuleFor(x => x.Role)
                .Must(role => AllowedRoles.Contains(role!.Trim(), StringComparer.OrdinalIgnoreCase))
                .WithMessage("Vai trò lọc không hợp lệ (chỉ chấp nhận 'Admin', 'Staff', hoặc 'Customer').");
        });
    }
}

public sealed partial class UpdateAdminUserProfileRequestValidator : AbstractValidator<UpdateAdminUserProfileRequest>
{
    [GeneratedRegex(@"^(0[35789])\d{8}$")]
    private static partial Regex VnPhoneRegex();

    public UpdateAdminUserProfileRequestValidator()
    {
        RuleFor(x => x.FullName)
            .Must(name => !string.IsNullOrWhiteSpace(name))
            .WithMessage("Họ tên không được để trống.")
            .Must(name => name == null || name.Trim().Length <= 100)
            .WithMessage("Họ tên tối đa 100 ký tự.");

        RuleFor(x => x.PhoneNumber)
            .Must(phone => string.IsNullOrWhiteSpace(phone) || VnPhoneRegex().IsMatch(phone.Trim()))
            .WithMessage("Số điện thoại không hợp lệ (định dạng Việt Nam).");

        When(x => !string.IsNullOrWhiteSpace(x.Email), () =>
        {
            RuleFor(x => x.Email!)
                .Must(e => e.Trim().Length <= 256)
                .WithMessage("Email tối đa 256 ký tự.")
                .Must(e => new System.ComponentModel.DataAnnotations.EmailAddressAttribute().IsValid(e.Trim()))
                .WithMessage("Email không hợp lệ.");
        });
    }
}
