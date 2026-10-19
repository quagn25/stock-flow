namespace StockFlow.Application.Features.Reports.DTOs;

public class PaymentMethodStat
{
    public string Method { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal Amount { get; set; }
    public decimal Percentage { get; set; }
}

public class PaymentStatusStat
{
    public string Status { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal Amount { get; set; }
}

public class PaymentBreakdownDto
{
    public decimal TotalPaidAmount { get; set; }
    public IEnumerable<PaymentMethodStat> ByMethod { get; set; } = [];
    public IEnumerable<PaymentStatusStat> ByStatus { get; set; } = [];
}
