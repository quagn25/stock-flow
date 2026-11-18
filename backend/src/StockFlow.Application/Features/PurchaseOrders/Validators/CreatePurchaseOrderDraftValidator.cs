using FluentValidation;
using StockFlow.Application.Features.PurchaseOrders.DTOs;

namespace StockFlow.Application.Features.PurchaseOrders.Validators;

public class CreatePurchaseOrderDraftValidator : AbstractValidator<CreatePurchaseOrderDraftRequest>
{
    public CreatePurchaseOrderDraftValidator()
    {
        RuleFor(x => x.SupplierId).GreaterThan(0).WithMessage("SupplierId không hợp lệ.");
        
        RuleFor(x => x.ExpectedDeliveryDate)
            .GreaterThanOrEqualTo(DateTime.Today).When(x => x.ExpectedDeliveryDate.HasValue)
            .WithMessage("Ngày dự kiến giao hàng không được trong quá khứ.");

        RuleFor(x => x.Items)
            .NotEmpty().WithMessage("Đơn hàng phải có ít nhất một sản phẩm.");

        RuleForEach(x => x.Items).SetValidator(new PurchaseOrderItemRequestValidator());
    }
}
