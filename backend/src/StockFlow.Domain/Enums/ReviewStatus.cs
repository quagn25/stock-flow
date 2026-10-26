namespace StockFlow.Domain.Enums;

public enum ReviewStatus
{
    Pending = 1,    // Chờ duyệt
    Approved = 2,   // Đã duyệt (hiển thị công khai)
    Rejected = 3    // Bị từ chối / Ẩn
}
