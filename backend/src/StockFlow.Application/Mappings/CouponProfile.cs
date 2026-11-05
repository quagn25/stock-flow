using AutoMapper;
using StockFlow.Application.Features.Coupons.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Mappings;

public class CouponProfile : Profile
{
    public CouponProfile()
    {
        CreateMap<Coupon, CouponDto>();
    }
}
