using FluentValidation;
using StockFlow.Application.Features.StoreSettings.DTOs;

namespace StockFlow.Application.Features.StoreSettings.Validators;

public class UpdateStoreSettingValidator : AbstractValidator<UpdateStoreSettingRequest>
{
    public UpdateStoreSettingValidator()
    {
        RuleFor(x => x.StoreName)
            .NotEmpty().WithMessage("Tên cửa hàng không được để trống.")
            .MaximumLength(150);

        RuleFor(x => x.Email)
            .EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email))
            .WithMessage("Email không hợp lệ.");

        RuleFor(x => x.BankCode)
            .NotEmpty().WithMessage("Mã ngân hàng không được để trống.")
            .Matches("^[A-Za-z0-9]{2,20}$").WithMessage("Mã ngân hàng chỉ gồm chữ và số (2-20 ký tự).");

        RuleFor(x => x.BankName)
            .NotEmpty().WithMessage("Tên ngân hàng không được để trống.")
            .MaximumLength(120);

        RuleFor(x => x.BankAccount)
            .NotEmpty().WithMessage("Số tài khoản ngân hàng không được để trống.")
            .Matches("^[0-9A-Za-z]{4,30}$").WithMessage("Số tài khoản ngân hàng không hợp lệ.");

        RuleFor(x => x.BankOwner)
            .NotEmpty().WithMessage("Tên chủ tài khoản không được để trống.")
            .MaximumLength(150);
    }
}
