namespace StockFlow.Domain.Enums;

public enum NotificationType
{
    // Thông báo đơn hàng (gửi cho Customer)
    OrderConfirmed = 1,
    OrderShipped = 2,
    OrderCompleted = 3,
    OrderCancelled = 4,

    // Thông báo thanh toán (gửi cho Customer)
    PaymentPaid = 5,
    PaymentFailed = 6,

    // Cảnh báo tồn kho & Nhập hàng (gửi cho Admin/Staff)
    LowStockAlert = 7,
    PurchaseOrderReceived = 8
}