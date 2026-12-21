using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Coupons.DTOs;

public class AvailableCouponDto
{
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public decimal? MaxDiscountAmount { get; set; }
    public decimal? MinOrderAmount { get; set; }
    public DateTime? EndDate { get; set; }
}
