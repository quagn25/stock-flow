namespace StockFlow.Application.Features.Coupons.DTOs;

public class ValidateCouponRequest
{
    public string Code { get; set; } = string.Empty;
    public decimal OrderAmount { get; set; }
}
