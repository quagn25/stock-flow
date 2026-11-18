using FluentValidation;
using StockFlow.Application.Features.Inventory.DTOs;

namespace StockFlow.Application.Features.Inventory.Validators;

public class UpdateMinimumStockRequestValidator : AbstractValidator<UpdateMinimumStockRequest>
{
    public UpdateMinimumStockRequestValidator()
    {
        RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("ProductId không hợp lệ.");
        RuleFor(x => x.MinimumStock).GreaterThanOrEqualTo(0).WithMessage("Số lượng tồn kho tối thiểu không được âm.");
    }
}
