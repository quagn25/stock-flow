using FluentValidation;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.Application.Features.Inventory.Validators;

public class AdjustInventoryRequestValidator : AbstractValidator<AdjustInventoryRequest>
{
    public AdjustInventoryRequestValidator()
    {
        RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("ProductId không hợp lệ.");
        RuleFor(x => x.QuantityChange).NotEqual(0).WithMessage("Số lượng điều chỉnh không được bằng 0.");
        RuleFor(x => x.Note).NotEmpty().WithMessage("Lý do điều chỉnh là bắt buộc.").MaximumLength(500).WithMessage("Lý do không được vượt quá 500 ký tự.");
    }
}
