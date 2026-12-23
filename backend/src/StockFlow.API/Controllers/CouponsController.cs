using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using StockFlow.Application.Features.Coupons.DTOs;
using StockFlow.Application.Features.Coupons.Services;

namespace StockFlow.API.Controllers;

[ApiController]
public class CouponsController : ControllerBase
{
    private readonly ICouponService _couponService;

    public CouponsController(ICouponService couponService)
    {
        _couponService = couponService;
    }

    /// <summary>
    /// Kiểm tra tính hợp lệ của mã giảm giá khi khách hàng nhập tại giỏ hàng / thanh toán.
    /// Cho phép gọi công khai không cần đăng nhập.
    /// </summary>
    [HttpPost("api/coupons/validate")]
    [EnableRateLimiting("CouponValidateRateLimit")]
    public async Task<IActionResult> ValidateCoupon([FromBody] ValidateCouponRequest request)
    {
        var result = await _couponService.ValidateCouponAsync(request);
        if (result.IsFailure)
            return BadRequest(result.Error);
        return Ok(result.Value);
    }

    /// <summary>
    /// Lấy danh sách mã giảm giá đang còn hiệu lực để khách chọn nhanh khi thanh toán.
    /// </summary>
    [HttpGet("api/coupons/available")]
    [AllowAnonymous]
    public async Task<IActionResult> GetAvailableCoupons()
    {
        var result = await _couponService.GetAvailableCouponsAsync();
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    /// <summary>
    /// Lấy danh sách mã giảm giá phân trang dành cho Admin / Staff.
    /// </summary>
    [HttpGet("api/admin/coupons")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetCoupons([FromQuery] CouponListQuery query)
    {
        var result = await _couponService.GetCouponsAsync(query);
        if (result.IsSuccess)
            return Ok(result.Value);

        return BadRequest(result.Error);
    }

    /// <summary>
    /// Lấy chi tiết một mã giảm giá.
    /// </summary>
    [HttpGet("api/admin/coupons/{id}")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetCouponById(int id)
    {
        var result = await _couponService.GetCouponByIdAsync(id);
        if (result.IsSuccess)
            return Ok(result.Value);

        if (result.Error.Code.Contains("NotFound"))
            return NotFound(result.Error);

        return BadRequest(result.Error);
    }

    /// <summary>
    /// Tạo mới một mã giảm giá (chỉ Admin).
    /// </summary>
    [HttpPost("api/admin/coupons")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateCoupon([FromBody] CreateCouponRequest request)
    {
        var result = await _couponService.CreateCouponAsync(request);
        if (result.IsSuccess)
            return CreatedAtAction(nameof(GetCouponById), new { id = result.Value.Id }, result.Value);

        if (result.Error.Code.Contains("Conflict"))
            return Conflict(result.Error);

        return BadRequest(result.Error);
    }

    /// <summary>
    /// Cập nhật thông tin mã giảm giá (chỉ Admin).
    /// </summary>
    [HttpPut("api/admin/coupons/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateCoupon(int id, [FromBody] UpdateCouponRequest request)
    {
        var result = await _couponService.UpdateCouponAsync(id, request);
        if (result.IsSuccess)
            return Ok(result.Value);

        if (result.Error.Code.Contains("NotFound"))
            return NotFound(result.Error);

        if (result.Error.Code.Contains("Conflict"))
            return Conflict(result.Error);

        return BadRequest(result.Error);
    }

    /// <summary>
    /// Xóa hoặc vô hiệu hóa mã giảm giá (chỉ Admin).
    /// </summary>
    [HttpDelete("api/admin/coupons/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCoupon(int id)
    {
        var result = await _couponService.DeleteCouponAsync(id);
        if (result.IsSuccess)
            return Ok(new { success = true, message = "Thao tác thành công." });

        if (result.Error.Code.Contains("NotFound"))
            return NotFound(result.Error);

        return BadRequest(result.Error);
    }

    /// <summary>
    /// Bật / tắt trạng thái kích hoạt của mã giảm giá (chỉ Admin).
    /// </summary>
    [HttpPatch("api/admin/coupons/{id}/toggle-status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ToggleCouponStatus(int id)
    {
        var result = await _couponService.ToggleCouponStatusAsync(id);
        if (result.IsSuccess)
            return Ok(new { success = true, isActive = result.Value });

        if (result.Error.Code.Contains("NotFound"))
            return NotFound(result.Error);

        return BadRequest(result.Error);
    }
}
