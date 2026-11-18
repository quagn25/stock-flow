using AutoMapper;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Coupons.DTOs;
using StockFlow.Application.Features.Coupons.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using System.Linq.Expressions;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Coupons;

[Trait("Feature", "Coupons")]
public class CouponServiceTests
{
    private readonly Mock<IRepository<Coupon, int>> _couponRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly Mock<IMapper> _mapperMock;
    private readonly CouponService _couponService;

    public CouponServiceTests()
    {
        _couponRepoMock = new Mock<IRepository<Coupon, int>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();
        _mapperMock = new Mock<IMapper>();

        _mapperMock.Setup(m => m.Map<CouponDto>(It.IsAny<Coupon>()))
            .Returns((Coupon c) => new CouponDto
            {
                Id = c.Id,
                Code = c.Code,
                DiscountType = c.DiscountType,
                DiscountValue = c.DiscountValue,
                IsActive = c.IsActive
            });

        _mapperMock.Setup(m => m.Map<List<CouponDto>>(It.IsAny<List<Coupon>>()))
            .Returns((List<Coupon> list) => list.Select(c => new CouponDto
            {
                Id = c.Id,
                Code = c.Code,
                DiscountType = c.DiscountType,
                DiscountValue = c.DiscountValue,
                IsActive = c.IsActive
            }).ToList());

        _couponService = new CouponService(
            _couponRepoMock.Object,
            _unitOfWorkMock.Object,
            _mapperMock.Object
        );
    }

    [Fact]
    public async Task CreateCouponAsync_Should_Return_Conflict_When_Code_Exists()
    {
        // Arrange
        _couponRepoMock.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<Coupon, bool>>>(), default))
            .ReturnsAsync(true);

        var request = new CreateCouponRequest
        {
            Code = "EXISTING",
            DiscountType = DiscountType.Percentage,
            DiscountValue = 10
        };

        // Act
        var result = await _couponService.CreateCouponAsync(request);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Contains("CodeExists", result.Error.Code);
    }

    [Fact]
    public async Task CreateCouponAsync_Should_Succeed_When_Valid()
    {
        // Arrange
        _couponRepoMock.Setup(r => r.AnyAsync(It.IsAny<Expression<Func<Coupon, bool>>>(), default))
            .ReturnsAsync(false);

        var request = new CreateCouponRequest
        {
            Code = "NEWCOUPON",
            DiscountType = DiscountType.FixedAmount,
            DiscountValue = 20000
        };

        // Act
        var result = await _couponService.CreateCouponAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal("NEWCOUPON", result.Value.Code);
        _couponRepoMock.Verify(r => r.AddAsync(It.IsAny<Coupon>(), default), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }

    [Fact]
    public async Task ValidateCouponAsync_Should_Return_Invalid_When_NotFound()
    {
        // Arrange
        _couponRepoMock.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<Coupon, bool>>>(), default))
            .ReturnsAsync((Coupon?)null);

        var request = new ValidateCouponRequest
        {
            Code = "NOTFOUND",
            OrderAmount = 100000
        };

        // Act
        var result = await _couponService.ValidateCouponAsync(request);

        // Assert
        Assert.True(result.IsSuccess); // Return response DTO with IsValid = false
        Assert.False(result.Value.IsValid);
        Assert.NotNull(result.Value.ErrorMessage);
    }

    [Fact]
    public async Task ValidateCouponAsync_Should_Calculate_Discount_Correctly()
    {
        // Arrange
        var coupon = new Coupon("SALE10", DiscountType.Percentage, 10, maxDiscountAmount: 30000);
        _couponRepoMock.Setup(r => r.FirstOrDefaultAsync(It.IsAny<Expression<Func<Coupon, bool>>>(), default))
            .ReturnsAsync(coupon);

        var request = new ValidateCouponRequest
        {
            Code = "SALE10",
            OrderAmount = 200000
        };

        // Act
        var result = await _couponService.ValidateCouponAsync(request);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.True(result.Value.IsValid);
        Assert.Equal(20000, result.Value.DiscountAmount);
        Assert.Equal(180000, result.Value.FinalAmount);
    }

    [Fact]
    public async Task ToggleCouponStatusAsync_Should_Invert_Active_Status()
    {
        // Arrange
        var coupon = new Coupon("TOGGLE", DiscountType.Percentage, 10, isActive: true);
        _couponRepoMock.Setup(r => r.GetByIdAsync(1, default))
            .ReturnsAsync(coupon);

        // Act
        var result = await _couponService.ToggleCouponStatusAsync(1);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.False(result.Value); // Was true, now false
        Assert.False(coupon.IsActive);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(default), Times.Once);
    }
}
