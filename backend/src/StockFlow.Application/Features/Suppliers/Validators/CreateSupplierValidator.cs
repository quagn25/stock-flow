using FluentValidation;
using StockFlow.Application.Features.Suppliers.DTOs;

namespace StockFlow.Application.Features.Suppliers.Validators;

public class CreateSupplierValidator : AbstractValidator<CreateSupplierRequest>
{
    public CreateSupplierValidator()
    {
        RuleFor(x => x.SupplierCode)
            .NotEmpty().WithMessage("Mã nhà cung cấp không được để trống.")
            .MaximumLength(50).WithMessage("Mã nhà cung cấp không vượt quá 50 ký tự.")
            .Matches("^[a-zA-Z0-9-_]+$").WithMessage("Mã nhà cung cấp chỉ được chứa chữ cái, số, dấu gạch ngang và gạch dưới.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên nhà cung cấp không được để trống.")
            .MaximumLength(200).WithMessage("Tên nhà cung cấp không vượt quá 200 ký tự.");

        RuleFor(x => x.ContactName)
            .MaximumLength(100).WithMessage("Tên người liên hệ không vượt quá 100 ký tự.");

        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage("Số điện thoại không được để trống.")
            .MaximumLength(20).WithMessage("Số điện thoại không vượt quá 20 ký tự.");

        RuleFor(x => x.Email)
            .MaximumLength(150).WithMessage("Email không vượt quá 150 ký tự.")
            .EmailAddress().When(x => !string.IsNullOrEmpty(x.Email)).WithMessage("Email không đúng định dạng.");

        RuleFor(x => x.Address)
            .MaximumLength(300).WithMessage("Địa chỉ không vượt quá 300 ký tự.");
    }
}
