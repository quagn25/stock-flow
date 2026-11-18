using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using Xunit;

namespace StockFlow.UnitTests.Domain.Entities;

[Trait("Domain", "Coupon")]
public class CouponTests
{
    [Fact]
    public void Constructor_Should_Create_Valid_Coupon()
    {
        // Act
        var coupon = new Coupon(
            code: "vegist10",
            discountType: DiscountType.Percentage,
            discountValue: 10,
            description: "Giảm 10%",
            maxDiscountAmount: 50000,
            minOrderAmount: 100000
        );

        // Assert
        Assert.Equal("VEGIST10", coupon.Code);
        Assert.Equal(DiscountType.Percentage, coupon.DiscountType);
        Assert.Equal(10, coupon.DiscountValue);
        Assert.Equal(50000, coupon.MaxDiscountAmount);
        Assert.Equal(100000, coupon.MinOrderAmount);
        Assert.True(coupon.IsActive);
        Assert.Equal(0, coupon.TimesUsed);
    }

    [Fact]
    public void Constructor_Should_Throw_When_Code_Is_Empty()
    {
        Assert.Throws<ArgumentException>(() => new Coupon(
            code: "",
            discountType: DiscountType.Percentage,
            discountValue: 10
        ));
    }

    [Fact]
    public void Constructor_Should_Throw_When_DiscountValue_Is_Negative_Or_Zero()
    {
        Assert.Throws<ArgumentException>(() => new Coupon(
            code: "TEST",
            discountType: DiscountType.Percentage,
            discountValue: 0
        ));
    }

    [Fact]
    public void Constructor_Should_Throw_When_Percentage_Exceeds_100()
    {
        Assert.Throws<ArgumentException>(() => new Coupon(
            code: "TEST",
            discountType: DiscountType.Percentage,
            discountValue: 105
        ));
    }

    [Fact]
    public void CalculateDiscount_Percentage_Should_Cap_At_MaxDiscountAmount()
    {
        // Arrange: 20% discount up to 30,000 max
        var coupon = new Coupon("SALE20", DiscountType.Percentage, 20, maxDiscountAmount: 30000);

        // Act: Order 200,000 -> 20% is 40,000 -> Capped at 30,000
        var discount = coupon.CalculateDiscount(200000);

        // Assert
        Assert.Equal(30000, discount);
    }

    [Fact]
    public void CalculateDiscount_FixedAmount_Should_Not_Exceed_OrderAmount()
    {
        // Arrange: 50,000 fixed discount
        var coupon = new Coupon("FIXED50", DiscountType.FixedAmount, 50000);

        // Act: Order 35,000 -> Cannot discount 50,000 -> Capped at 35,000
        var discount = coupon.CalculateDiscount(35000);

        // Assert
        Assert.Equal(35000, discount);
    }

    [Fact]
    public void IsValid_Should_Return_False_When_Inactive()
    {
        var coupon = new Coupon("INACTIVE", DiscountType.Percentage, 10, isActive: false);

        var isValid = coupon.IsValid(100000, out var error);

        Assert.False(isValid);
        Assert.NotNull(error);
        Assert.Contains("vô hiệu hóa", error);
    }

    [Fact]
    public void IsValid_Should_Return_False_When_Expired()
    {
        var pastDate = DateTime.UtcNow.AddDays(-1);
        var coupon = new Coupon("EXPIRED", DiscountType.Percentage, 10, endDate: pastDate);

        var isValid = coupon.IsValid(100000, out var error);

        Assert.False(isValid);
        Assert.NotNull(error);
        Assert.Contains("hết hạn", error);
    }

    [Fact]
    public void IsValid_Should_Return_False_When_UsageLimit_Reached()
    {
        var coupon = new Coupon("LIMIT1", DiscountType.Percentage, 10, usageLimit: 1);
        coupon.IncrementUsage();

        var isValid = coupon.IsValid(100000, out var error);

        Assert.False(isValid);
        Assert.NotNull(error);
        Assert.Contains("hết lượt", error);
    }

    [Fact]
    public void IsValid_Should_Return_False_When_Below_MinOrderAmount()
    {
        var coupon = new Coupon("MIN200K", DiscountType.Percentage, 10, minOrderAmount: 200000);

        var isValid = coupon.IsValid(150000, out var error);

        Assert.False(isValid);
        Assert.NotNull(error);
        Assert.Contains("tối thiểu", error);
    }

    [Fact]
    public void IsValid_Should_Return_True_When_All_Conditions_Met()
    {
        var coupon = new Coupon(
            "VALID",
            DiscountType.Percentage,
            10,
            minOrderAmount: 100000,
            startDate: DateTime.UtcNow.AddDays(-1),
            endDate: DateTime.UtcNow.AddDays(7),
            usageLimit: 10
        );

        var isValid = coupon.IsValid(150000, out var error);

        Assert.True(isValid);
        Assert.Null(error);
    }

    [Fact]
    public void DecrementUsage_Should_Decrease_TimesUsed_And_Not_Fall_Below_Zero()
    {
        var coupon = new Coupon("TESTDEC", DiscountType.Percentage, 10);
        Assert.Equal(0, coupon.TimesUsed);

        // Cannot fall below 0
        coupon.DecrementUsage();
        Assert.Equal(0, coupon.TimesUsed);

        // Increment to 2
        coupon.IncrementUsage();
        coupon.IncrementUsage();
        Assert.Equal(2, coupon.TimesUsed);

        // Decrement back to 1
        coupon.DecrementUsage();
        Assert.Equal(1, coupon.TimesUsed);
    }
}
