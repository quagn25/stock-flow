using FluentValidation;
using StockFlow.Application.Features.Payments.DTOs;

namespace StockFlow.Application.Features.Payments.Validators;

public class VerifyBankTransferRequestValidator : AbstractValidator<VerifyBankTransferRequest>
{
    public VerifyBankTransferRequestValidator()
    {
        RuleFor(x => x.TransactionCode)
            .NotEmpty().WithMessage("Mã giao dịch không được để trống.")
            .MaximumLength(100).WithMessage("Mã giao dịch không vượt quá 100 ký tự.");

        RuleFor(x => x.ReceivedAmount)
            .GreaterThan(0).WithMessage("Số tiền đối soát phải lớn hơn 0.");

        RuleFor(x => x.Note)
            .MaximumLength(500).WithMessage("Ghi chú không vượt quá 500 ký tự.");
    }
}

public class MarkPaymentFailedRequestValidator : AbstractValidator<MarkPaymentFailedRequest>
{
    public MarkPaymentFailedRequestValidator()
    {
        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Lý do thất bại không được để trống.")
            .MaximumLength(500).WithMessage("Lý do không vượt quá 500 ký tự.");
    }
}

public class RefundPaymentRequestValidator : AbstractValidator<RefundPaymentRequest>
{
    public RefundPaymentRequestValidator()
    {
        RuleFor(x => x.RefundReference)
            .NotEmpty().WithMessage("Mã đối chiếu hoàn tiền không được để trống.")
            .MaximumLength(100).WithMessage("Mã đối chiếu không vượt quá 100 ký tự.");

        RuleFor(x => x.Reason)
            .NotEmpty().WithMessage("Lý do hoàn tiền không được để trống.")
            .MaximumLength(500).WithMessage("Lý do không vượt quá 500 ký tự.");
    }
}

public class PaymentListQueryValidator : AbstractValidator<PaymentListQuery>
{
    public PaymentListQueryValidator()
    {
        RuleFor(x => x.PageNumber)
            .GreaterThanOrEqualTo(1).WithMessage("Trang phải lớn hơn hoặc bằng 1.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100).WithMessage("Kích thước trang phải từ 1 đến 100.");
    }
}
