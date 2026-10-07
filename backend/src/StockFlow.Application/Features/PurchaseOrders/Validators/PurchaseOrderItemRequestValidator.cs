using FluentValidation;
using StockFlow.Application.Features.PurchaseOrders.DTOs;

namespace StockFlow.Application.Features.PurchaseOrders.Validators;

public class PurchaseOrderItemRequestValidator : AbstractValidator<PurchaseOrderItemRequest>
{
    public PurchaseOrderItemRequestValidator()
    {
        RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("ProductId không hợp lệ.");
        RuleFor(x => x.Quantity).GreaterThan(0).WithMessage("Số lượng phải lớn hơn 0.");
        RuleFor(x => x.UnitCost).GreaterThanOrEqualTo(0).WithMessage("Giá nhập không được âm.");
    }
}
