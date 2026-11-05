using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Coupons.DTOs;

public class CouponDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public decimal? MaxDiscountAmount { get; set; }
    public decimal? MinOrderAmount { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public int? UsageLimit { get; set; }
    public int TimesUsed { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool IsExpired => EndDate.HasValue && DateTime.UtcNow > EndDate.Value;
    public bool IsExhausted => UsageLimit.HasValue && TimesUsed >= UsageLimit.Value;
}
