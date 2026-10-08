using FluentValidation;
using StockFlow.Application.Features.Customers.DTOs;

namespace StockFlow.Application.Features.Customers.Validators;

public class UpdateCustomerProfileValidator : AbstractValidator<UpdateCustomerProfileRequest>
{
    public UpdateCustomerProfileValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.PhoneNumber)
            .NotEmpty()
            .Matches(@"^(0[3|5|7|8|9])+([0-9]{8})$").WithMessage("Số điện thoại không hợp lệ (định dạng Việt Nam).");
    }
}
