using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities;

public class Coupon : BaseEntity<int>
{
    public string Code { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public DiscountType DiscountType { get; private set; }
    public decimal DiscountValue { get; private set; }
    public decimal? MaxDiscountAmount { get; private set; }
    public decimal? MinOrderAmount { get; private set; }
    public DateTime? StartDate { get; private set; }
    public DateTime? EndDate { get; private set; }
    public int? UsageLimit { get; private set; }
    public int TimesUsed { get; private set; }
    public bool IsActive { get; private set; }

    private Coupon() { }

    public Coupon(
        string code,
        DiscountType discountType,
        decimal discountValue,
        string? description = null,
        decimal? maxDiscountAmount = null,
        decimal? minOrderAmount = null,
        DateTime? startDate = null,
        DateTime? endDate = null,
        int? usageLimit = null,
        bool isActive = true)
    {
        if (string.IsNullOrWhiteSpace(code)) throw new ArgumentException("Coupon code is required", nameof(code));
        if (discountValue <= 0) throw new ArgumentException("Discount value must be greater than zero", nameof(discountValue));
        if (discountType == DiscountType.Percentage && discountValue > 100)
            throw new ArgumentException("Percentage discount cannot exceed 100%", nameof(discountValue));
        if (maxDiscountAmount.HasValue && maxDiscountAmount.Value <= 0)
            throw new ArgumentException("Max discount amount must be greater than zero", nameof(maxDiscountAmount));
        if (minOrderAmount.HasValue && minOrderAmount.Value < 0)
            throw new ArgumentException("Min order amount cannot be negative", nameof(minOrderAmount));
        if (usageLimit.HasValue && usageLimit.Value <= 0)
            throw new ArgumentException("Usage limit must be greater than zero", nameof(usageLimit));
        if (startDate.HasValue && endDate.HasValue && startDate.Value > endDate.Value)
            throw new ArgumentException("Start date cannot be after end date", nameof(startDate));

        Code = code.Trim().ToUpperInvariant();
        DiscountType = discountType;
        DiscountValue = discountValue;
        Description = description?.Trim();
        MaxDiscountAmount = maxDiscountAmount;
        MinOrderAmount = minOrderAmount;
        StartDate = startDate;
        EndDate = endDate;
        UsageLimit = usageLimit;
        TimesUsed = 0;
        IsActive = isActive;
    }

    public void Update(
        string code,
        DiscountType discountType,
        decimal discountValue,
        string? description,
        decimal? maxDiscountAmount,
        decimal? minOrderAmount,
        DateTime? startDate,
        DateTime? endDate,
        int? usageLimit,
        bool isActive)
    {
        if (string.IsNullOrWhiteSpace(code)) throw new ArgumentException("Coupon code is required", nameof(code));
        if (discountValue <= 0) throw new ArgumentException("Discount value must be greater than zero", nameof(discountValue));
        if (discountType == DiscountType.Percentage && discountValue > 100)
            throw new ArgumentException("Percentage discount cannot exceed 100%", nameof(discountValue));
        if (maxDiscountAmount.HasValue && maxDiscountAmount.Value <= 0)
            throw new ArgumentException("Max discount amount must be greater than zero", nameof(maxDiscountAmount));
        if (minOrderAmount.HasValue && minOrderAmount.Value < 0)
            throw new ArgumentException("Min order amount cannot be negative", nameof(minOrderAmount));
        if (usageLimit.HasValue && usageLimit.Value <= 0)
            throw new ArgumentException("Usage limit must be greater than zero", nameof(usageLimit));
        if (startDate.HasValue && endDate.HasValue && startDate.Value > endDate.Value)
            throw new ArgumentException("Start date cannot be after end date", nameof(startDate));

        Code = code.Trim().ToUpperInvariant();
        DiscountType = discountType;
        DiscountValue = discountValue;
        Description = description?.Trim();
        MaxDiscountAmount = maxDiscountAmount;
        MinOrderAmount = minOrderAmount;
        StartDate = startDate;
        EndDate = endDate;
        UsageLimit = usageLimit;
        IsActive = isActive;
    }

    public bool IsValid(decimal orderAmount, out string? errorMessage)
    {
        if (!IsActive)
        {
            errorMessage = "Mã giảm giá này hiện đang bị vô hiệu hóa.";
            return false;
        }

        var now = DateTime.UtcNow;
        if (StartDate.HasValue && now < StartDate.Value)
        {
            errorMessage = $"Mã giảm giá chỉ có hiệu lực từ ngày {StartDate.Value:dd/MM/yyyy}.";
            return false;
        }

        if (EndDate.HasValue && now > EndDate.Value)
        {
            errorMessage = "Mã giảm giá đã hết hạn sử dụng.";
            return false;
        }

        if (UsageLimit.HasValue && TimesUsed >= UsageLimit.Value)
        {
            errorMessage = "Mã giảm giá đã hết lượt sử dụng.";
            return false;
        }

        if (MinOrderAmount.HasValue && orderAmount < MinOrderAmount.Value)
        {
            errorMessage = $"Đơn hàng cần đạt tối thiểu {MinOrderAmount.Value:N0}₫ để áp dụng mã này.";
            return false;
        }

        errorMessage = null;
        return true;
    }

    public decimal CalculateDiscount(decimal orderAmount)
    {
        if (orderAmount <= 0) return 0;

        decimal calculated = 0;
        if (DiscountType == DiscountType.Percentage)
        {
            calculated = Math.Round(orderAmount * (DiscountValue / 100m), 2);
            if (MaxDiscountAmount.HasValue && calculated > MaxDiscountAmount.Value)
            {
                calculated = MaxDiscountAmount.Value;
            }
        }
        else // FixedAmount
        {
            calculated = DiscountValue;
        }

        return Math.Max(0, Math.Min(calculated, orderAmount));
    }

    public void IncrementUsage()
    {
        TimesUsed++;
    }

    public void DecrementUsage()
    {
        if (TimesUsed > 0)
        {
            TimesUsed--;
        }
    }

    public void ToggleActive()
    {
        IsActive = !IsActive;
    }
}
