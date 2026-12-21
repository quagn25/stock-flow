using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Coupons.DTOs;

namespace StockFlow.Application.Features.Coupons.Services;

public interface ICouponService
{
    Task<Result<PagedList<CouponDto>>> GetCouponsAsync(CouponListQuery query);
    Task<Result<CouponDto>> GetCouponByIdAsync(int id);
    Task<Result<CouponDto>> CreateCouponAsync(CreateCouponRequest request);
    Task<Result<CouponDto>> UpdateCouponAsync(int id, UpdateCouponRequest request);
    Task<Result<bool>> DeleteCouponAsync(int id);
    Task<Result<bool>> ToggleCouponStatusAsync(int id);
    Task<Result<ValidateCouponResponseDto>> ValidateCouponAsync(ValidateCouponRequest request);
    Task<Result<IReadOnlyList<AvailableCouponDto>>> GetAvailableCouponsAsync();
}
