using FluentValidation;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.Application.Features.Inventory.Validators;

public class StocktakeRequestValidator : AbstractValidator<StocktakeRequest>
{
    public StocktakeRequestValidator()
    {
        RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("ProductId không hợp lệ.");
        RuleFor(x => x.CountedQuantity).GreaterThanOrEqualTo(0).WithMessage("Số lượng kiểm đếm thực tế không được âm.");
        RuleFor(x => x.Note).NotEmpty().WithMessage("Lý do kiểm kê là bắt buộc.").MaximumLength(500).WithMessage("Lý do không được vượt quá 500 ký tự.");
    }
}
