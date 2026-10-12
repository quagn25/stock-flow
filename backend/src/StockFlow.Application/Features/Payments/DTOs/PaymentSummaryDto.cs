namespace StockFlow.Application.Features.Payments.DTOs;

public class PaymentSummaryDto
{
    public int PendingCount { get; set; }
    public decimal PendingAmount { get; set; }
    public int PaidCount { get; set; }
    public decimal PaidAmount { get; set; }
    public int FailedCount { get; set; }
    public int RefundedCount { get; set; }
    public decimal RefundedAmount { get; set; }
}
