namespace StockFlow.Application.Features.Payments.DTOs;

public class ConfirmCodRequest
{
    public string? Note { get; set; }
}

public class VerifyBankTransferRequest
{
    public string TransactionCode { get; set; } = string.Empty;
    public decimal ReceivedAmount { get; set; }
    public string? Note { get; set; }
}

public class MarkPaymentFailedRequest
{
    public string Reason { get; set; } = string.Empty;
}

public class RefundPaymentRequest
{
    public string RefundReference { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}
