namespace StockFlow.Domain.Enums
{
    public enum PaymentStatus
    {
        Pending = 1,    // Đang chờ thanh toán (chưa nhận được callback/webhook)
        Paid = 2,       // Đã thanh toán thành công
        Failed = 3,     // Giao dịch thất bại / bị hủy
        Refunded = 4    // Đã hoàn tiền cho khách hàng

    }
}