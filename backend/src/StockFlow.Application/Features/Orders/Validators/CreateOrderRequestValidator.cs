using FluentValidation;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.Validators;

public class CreateOrderRequestValidator : AbstractValidator<CreateOrderRequest>
{
    public CreateOrderRequestValidator()
    {
        RuleFor(x => x.CustomerAddressId)
            .GreaterThan(0).WithMessage("Địa chỉ giao hàng không hợp lệ.");

        RuleFor(x => x.PaymentMethod)
            .IsInEnum().WithMessage("Phương thức thanh toán không hợp lệ.")
            .Must(m => m != PaymentMethod.Cash).WithMessage("Phương thức tiền mặt chỉ áp dụng tại quầy POS.");

        RuleFor(x => x.Items)
            .NotEmpty().WithMessage("Đơn hàng phải có ít nhất 1 sản phẩm.");

        RuleForEach(x => x.Items).ChildRules(item =>
        {
            item.RuleFor(i => i.ProductId).GreaterThan(0).WithMessage("Sản phẩm không hợp lệ.");
            item.RuleFor(i => i.Quantity).GreaterThan(0).WithMessage("Số lượng sản phẩm phải lớn hơn 0.");
        });
    }
}
