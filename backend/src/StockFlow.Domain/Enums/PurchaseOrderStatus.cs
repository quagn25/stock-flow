namespace StockFlow.Domain.Enums
{
    public enum PurchaseOrderStatus
    {
        Draft = 1,      // Đơn nháp
        Ordered = 2,    // Đã đặt hàng NCC
        Received = 3,   // Đã nhận hàng & nhập kho
        Cancelled = 4   // Đã hủy
    }
}