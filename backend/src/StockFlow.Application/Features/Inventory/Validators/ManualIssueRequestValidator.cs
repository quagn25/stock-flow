using FluentValidation;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.Application.Features.Inventory.Validators;

public class ManualIssueRequestValidator : AbstractValidator<ManualIssueRequest>
{
    public ManualIssueRequestValidator()
    {
        RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("ProductId không hợp lệ.");
        RuleFor(x => x.Quantity).GreaterThan(0).WithMessage("Số lượng xuất kho phải lớn hơn 0.");
        RuleFor(x => x.Note).NotEmpty().WithMessage("Lý do xuất kho là bắt buộc.").MaximumLength(500).WithMessage("Lý do không được vượt quá 500 ký tự.");
    }
}
