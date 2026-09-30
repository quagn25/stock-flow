namespace StockFlow.Domain.Enums;

public enum OrderStatus
{
    Pending = 1,      // Chờ xác nhận / Chờ thanh toán
    Confirmed = 2,    // Đã xác nhận
    Processing = 3,   // Đang đóng gói / Xử lý
    Shipped = 4,      // Đang giao hàng
    Completed = 5,    // Hoàn tất đơn hàng
    Cancelled = 6     // Đã hủy
}