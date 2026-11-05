using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Coupons.DTOs;

public class ValidateCouponResponseDto
{
    public bool IsValid { get; set; }
    public string? ErrorMessage { get; set; }
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal FinalAmount { get; set; }
}
