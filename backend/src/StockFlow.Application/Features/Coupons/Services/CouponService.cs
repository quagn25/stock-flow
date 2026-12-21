using AutoMapper;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Coupons.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Coupons.Services;

public class CouponService : ICouponService
{
    private readonly IRepository<Coupon, int> _couponRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMapper _mapper;

    public CouponService(
        IRepository<Coupon, int> couponRepository,
        IUnitOfWork unitOfWork,
        IMapper mapper)
    {
        _couponRepository = couponRepository;
        _unitOfWork = unitOfWork;
        _mapper = mapper;
    }

    public async Task<Result<PagedList<CouponDto>>> GetCouponsAsync(CouponListQuery query)
    {
        var allCoupons = await _couponRepository.GetAllAsync();
        var queryable = allCoupons.AsQueryable();

        // Tìm kiếm theo code hoặc mô tả
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim().ToUpperInvariant();
            queryable = queryable.Where(c => c.Code.Contains(search) || 
                                           (c.Description != null && c.Description.ToUpperInvariant().Contains(search)));
        }

        // Lọc theo loại giảm giá
        if (query.DiscountType.HasValue)
        {
            queryable = queryable.Where(c => c.DiscountType == query.DiscountType.Value);
        }

        // Lọc theo trạng thái kích hoạt
        if (query.IsActive.HasValue)
        {
            queryable = queryable.Where(c => c.IsActive == query.IsActive.Value);
        }

        var now = DateTime.UtcNow;

        // Lọc theo trạng thái mở rộng
        if (!string.IsNullOrWhiteSpace(query.StatusFilter))
        {
            switch (query.StatusFilter.ToLowerInvariant())
            {
                case "active":
                    queryable = queryable.Where(c => c.IsActive && 
                        (!c.StartDate.HasValue || now >= c.StartDate.Value) &&
                        (!c.EndDate.HasValue || now <= c.EndDate.Value) &&
                        (!c.UsageLimit.HasValue || c.TimesUsed < c.UsageLimit.Value));
                    break;
                case "expired":
                    queryable = queryable.Where(c => c.EndDate.HasValue && now > c.EndDate.Value);
                    break;
                case "exhausted":
                    queryable = queryable.Where(c => c.UsageLimit.HasValue && c.TimesUsed >= c.UsageLimit.Value);
                    break;
                case "inactive":
                    queryable = queryable.Where(c => !c.IsActive);
                    break;
            }
        }

        // Sắp xếp
        queryable = query.SortBy?.ToLowerInvariant() switch
        {
            "code" => query.SortDirection?.ToLowerInvariant() == "asc" ? queryable.OrderBy(c => c.Code) : queryable.OrderByDescending(c => c.Code),
            "discountvalue" => query.SortDirection?.ToLowerInvariant() == "asc" ? queryable.OrderBy(c => c.DiscountValue) : queryable.OrderByDescending(c => c.DiscountValue),
            "timesused" => query.SortDirection?.ToLowerInvariant() == "asc" ? queryable.OrderBy(c => c.TimesUsed) : queryable.OrderByDescending(c => c.TimesUsed),
            _ => queryable.OrderByDescending(c => c.CreatedAt)
        };

        var totalCount = queryable.Count();
        var pageNumber = query.PageNumber > 0 ? query.PageNumber : 1;
        var pageSize = query.PageSize > 0 ? query.PageSize : 10;

        var pagedItems = queryable
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var dtos = _mapper.Map<List<CouponDto>>(pagedItems);

        return new PagedList<CouponDto>(dtos, pageNumber, pageSize, totalCount);
    }

    public async Task<Result<CouponDto>> GetCouponByIdAsync(int id)
    {
        var coupon = await _couponRepository.GetByIdAsync(id);
        if (coupon == null)
            return Error.NotFound("Coupon.NotFound", $"Không tìm thấy mã giảm giá với ID = {id}.");

        return _mapper.Map<CouponDto>(coupon);
    }

    public async Task<Result<CouponDto>> CreateCouponAsync(CreateCouponRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
            return Error.Validation("Coupon.CodeRequired", "Mã giảm giá không được để trống.");

        var cleanCode = request.Code.Trim().ToUpperInvariant();
        var exists = await _couponRepository.AnyAsync(c => c.Code == cleanCode);
        if (exists)
            return Error.Conflict("Coupon.CodeExists", $"Mã giảm giá '{cleanCode}' đã tồn tại.");

        if (request.DiscountValue <= 0)
            return Error.Validation("Coupon.InvalidValue", "Giá trị giảm giá phải lớn hơn 0.");

        if (request.DiscountType == DiscountType.Percentage && request.DiscountValue > 100)
            return Error.Validation("Coupon.InvalidPercentage", "Giảm giá theo phần trăm không thể vượt quá 100%.");

        if (request.StartDate.HasValue && request.EndDate.HasValue && request.StartDate.Value > request.EndDate.Value)
            return Error.Validation("Coupon.InvalidDates", "Ngày bắt đầu không được lớn hơn ngày kết thúc.");

        if (request.MaxDiscountAmount.HasValue && request.MaxDiscountAmount.Value <= 0)
            return Error.Validation("Coupon.InvalidMaxDiscount", "Mức giảm tối đa phải lớn hơn 0.");

        if (request.MinOrderAmount.HasValue && request.MinOrderAmount.Value < 0)
            return Error.Validation("Coupon.InvalidMinOrder", "Giá trị đơn tối thiểu không được âm.");

        if (request.UsageLimit.HasValue && request.UsageLimit.Value <= 0)
            return Error.Validation("Coupon.InvalidUsageLimit", "Giới hạn lượt sử dụng phải lớn hơn 0.");

        var coupon = new Coupon(
            cleanCode,
            request.DiscountType,
            request.DiscountValue,
            request.Description,
            request.MaxDiscountAmount,
            request.MinOrderAmount,
            request.StartDate,
            request.EndDate,
            request.UsageLimit,
            request.IsActive
        );

        await _couponRepository.AddAsync(coupon);
        await _unitOfWork.SaveChangesAsync();

        return _mapper.Map<CouponDto>(coupon);
    }

    public async Task<Result<CouponDto>> UpdateCouponAsync(int id, UpdateCouponRequest request)
    {
        var coupon = await _couponRepository.GetByIdAsync(id);
        if (coupon == null)
            return Error.NotFound("Coupon.NotFound", $"Không tìm thấy mã giảm giá với ID = {id}.");

        if (string.IsNullOrWhiteSpace(request.Code))
            return Error.Validation("Coupon.CodeRequired", "Mã giảm giá không được để trống.");

        var cleanCode = request.Code.Trim().ToUpperInvariant();
        if (coupon.Code != cleanCode)
        {
            var exists = await _couponRepository.AnyAsync(c => c.Code == cleanCode);
            if (exists)
                return Error.Conflict("Coupon.CodeExists", $"Mã giảm giá '{cleanCode}' đã tồn tại.");
        }

        if (request.DiscountValue <= 0)
            return Error.Validation("Coupon.InvalidValue", "Giá trị giảm giá phải lớn hơn 0.");

        if (request.DiscountType == DiscountType.Percentage && request.DiscountValue > 100)
            return Error.Validation("Coupon.InvalidPercentage", "Giảm giá theo phần trăm không thể vượt quá 100%.");

        if (request.StartDate.HasValue && request.EndDate.HasValue && request.StartDate.Value > request.EndDate.Value)
            return Error.Validation("Coupon.InvalidDates", "Ngày bắt đầu không được lớn hơn ngày kết thúc.");

        if (request.MaxDiscountAmount.HasValue && request.MaxDiscountAmount.Value <= 0)
            return Error.Validation("Coupon.InvalidMaxDiscount", "Mức giảm tối đa phải lớn hơn 0.");

        if (request.MinOrderAmount.HasValue && request.MinOrderAmount.Value < 0)
            return Error.Validation("Coupon.InvalidMinOrder", "Giá trị đơn tối thiểu không được âm.");

        if (request.UsageLimit.HasValue && request.UsageLimit.Value <= 0)
            return Error.Validation("Coupon.InvalidUsageLimit", "Giới hạn lượt sử dụng phải lớn hơn 0.");

        coupon.Update(
            cleanCode,
            request.DiscountType,
            request.DiscountValue,
            request.Description,
            request.MaxDiscountAmount,
            request.MinOrderAmount,
            request.StartDate,
            request.EndDate,
            request.UsageLimit,
            request.IsActive
        );

        _couponRepository.Update(coupon);
        await _unitOfWork.SaveChangesAsync();

        return _mapper.Map<CouponDto>(coupon);
    }

    public async Task<Result<bool>> DeleteCouponAsync(int id)
    {
        var coupon = await _couponRepository.GetByIdAsync(id);
        if (coupon == null)
            return Error.NotFound("Coupon.NotFound", $"Không tìm thấy mã giảm giá với ID = {id}.");

        // Nếu mã đã từng được sử dụng, chuyển sang vô hiệu hóa thay vì xóa cứng để bảo toàn lịch sử đơn
        if (coupon.TimesUsed > 0)
        {
            if (coupon.IsActive)
            {
                coupon.ToggleActive();
                _couponRepository.Update(coupon);
                await _unitOfWork.SaveChangesAsync();
            }
            return true;
        }

        _couponRepository.Remove(coupon);
        await _unitOfWork.SaveChangesAsync();
        return true;
    }

    public async Task<Result<bool>> ToggleCouponStatusAsync(int id)
    {
        var coupon = await _couponRepository.GetByIdAsync(id);
        if (coupon == null)
            return Error.NotFound("Coupon.NotFound", $"Không tìm thấy mã giảm giá với ID = {id}.");

        coupon.ToggleActive();
        _couponRepository.Update(coupon);
        await _unitOfWork.SaveChangesAsync();

        return coupon.IsActive;
    }

    public async Task<Result<ValidateCouponResponseDto>> ValidateCouponAsync(ValidateCouponRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
        {
            return new ValidateCouponResponseDto
            {
                IsValid = false,
                ErrorMessage = "Vui lòng nhập mã giảm giá.",
                FinalAmount = request.OrderAmount
            };
        }

        var cleanCode = request.Code.Trim().ToUpperInvariant();
        var coupon = await _couponRepository.FirstOrDefaultAsync(c => c.Code == cleanCode);
        if (coupon == null)
        {
            return new ValidateCouponResponseDto
            {
                IsValid = false,
                ErrorMessage = "Mã giảm giá không tồn tại hoặc đã bị xóa.",
                Code = cleanCode,
                FinalAmount = request.OrderAmount
            };
        }

        if (!coupon.IsValid(request.OrderAmount, out var errorMessage))
        {
            return new ValidateCouponResponseDto
            {
                IsValid = false,
                ErrorMessage = errorMessage,
                Code = cleanCode,
                Description = coupon.Description,
                DiscountType = coupon.DiscountType,
                DiscountValue = coupon.DiscountValue,
                FinalAmount = request.OrderAmount
            };
        }

        var discountAmount = coupon.CalculateDiscount(request.OrderAmount);
        var finalAmount = Math.Max(0, request.OrderAmount - discountAmount);

        return new ValidateCouponResponseDto
        {
            IsValid = true,
            ErrorMessage = null,
            Code = coupon.Code,
            Description = coupon.Description,
            DiscountType = coupon.DiscountType,
            DiscountValue = coupon.DiscountValue,
            DiscountAmount = discountAmount,
            FinalAmount = finalAmount
        };
    }

    public async Task<Result<IReadOnlyList<AvailableCouponDto>>> GetAvailableCouponsAsync()
    {
        var now = DateTime.UtcNow;
        var allCoupons = await _couponRepository.GetAllAsync();

        var available = allCoupons
            .Where(c => c.IsActive
                        && (!c.StartDate.HasValue || now >= c.StartDate.Value)
                        && (!c.EndDate.HasValue || now <= c.EndDate.Value)
                        && (!c.UsageLimit.HasValue || c.TimesUsed < c.UsageLimit.Value))
            .OrderBy(c => c.MinOrderAmount ?? 0m)
            .ThenByDescending(c => c.DiscountValue)
            .Select(c => new AvailableCouponDto
            {
                Code = c.Code,
                Description = c.Description,
                DiscountType = c.DiscountType,
                DiscountValue = c.DiscountValue,
                MaxDiscountAmount = c.MaxDiscountAmount,
                MinOrderAmount = c.MinOrderAmount,
                EndDate = c.EndDate
            })
            .ToList();

        return available;
    }
}
