using FluentValidation;
using StockFlow.Application.Features.Categories.DTOs;

namespace StockFlow.Application.Features.Categories.Validators;

public class CreateCategoryValidator : AbstractValidator<CreateCategoryRequest>
{
    public CreateCategoryValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên danh mục không được để trống.")
            .MaximumLength(255).WithMessage("Tên danh mục không vượt quá 255 ký tự.");
            
        RuleFor(x => x.Description)
            .MaximumLength(1000).WithMessage("Mô tả không vượt quá 1000 ký tự.");
    }
}

public class UpdateCategoryValidator : AbstractValidator<UpdateCategoryRequest>
{
    public UpdateCategoryValidator()
    {
        RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Tên danh mục không được để trống.")
            .MaximumLength(255).WithMessage("Tên danh mục không vượt quá 255 ký tự.");
            
        RuleFor(x => x.Description)
            .MaximumLength(1000).WithMessage("Mô tả không vượt quá 1000 ký tự.");
    }
}
