using FluentValidation;
using StockFlow.Application.Features.Products.DTOs;

namespace StockFlow.Application.Features.Products.Validators;

public class CreateProductValidator : AbstractValidator<CreateProductRequest>
{
    public CreateProductValidator()
    {
        RuleFor(x => x.SKU)
            .NotEmpty().WithMessage("SKU không được để trống.")
            .MaximumLength(50).WithMessage("SKU không được vượt quá 50 ký tự.")
            .Matches("^[a-zA-Z0-9-_]+$").WithMessage("SKU chỉ được chứa chữ cái, số, dấu gạch ngang và gạch dưới.");

        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên sản phẩm không được để trống.")
            .MaximumLength(200).WithMessage("Tên sản phẩm không được vượt quá 200 ký tự.");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("Mô tả không được vượt quá 2000 ký tự.");

        RuleFor(x => x.CostPrice)
            .GreaterThanOrEqualTo(0).WithMessage("Giá nhập không được âm.");

        RuleFor(x => x.SellingPrice)
            .GreaterThanOrEqualTo(0).WithMessage("Giá bán không được âm.")
            .GreaterThanOrEqualTo(x => x.CostPrice).WithMessage("Giá bán phải lớn hơn hoặc bằng giá nhập.");

        RuleFor(x => x.CategoryId)
            .GreaterThan(0).WithMessage("Danh mục không hợp lệ.");
    }
}

public class UpdateProductValidator : AbstractValidator<UpdateProductRequest>
{
    public UpdateProductValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên sản phẩm không được để trống.")
            .MaximumLength(200).WithMessage("Tên sản phẩm không được vượt quá 200 ký tự.");

        RuleFor(x => x.Description)
            .MaximumLength(2000).WithMessage("Mô tả không được vượt quá 2000 ký tự.");

        RuleFor(x => x.CostPrice)
            .GreaterThanOrEqualTo(0).WithMessage("Giá nhập không được âm.");

        RuleFor(x => x.SellingPrice)
            .GreaterThanOrEqualTo(0).WithMessage("Giá bán không được âm.")
            .GreaterThanOrEqualTo(x => x.CostPrice).WithMessage("Giá bán phải lớn hơn hoặc bằng giá nhập.");

        RuleFor(x => x.CategoryId)
            .GreaterThan(0).WithMessage("Danh mục không hợp lệ.");
    }
}
