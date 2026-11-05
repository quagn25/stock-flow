using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Coupons.DTOs;

public class CouponListQuery
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? Search { get; set; }
    public DiscountType? DiscountType { get; set; }
    public bool? IsActive { get; set; }
    public string? StatusFilter { get; set; } // "active", "expired", "exhausted", "all"
    public string? SortBy { get; set; }
    public string? SortDirection { get; set; }
}
