namespace StockFlow.Domain.Enums;

public enum TransactionType
{
    Import = 1,                 // Nhập kho (nhận Purchase Order)
    Sale = 2,                   // Xuất kho bán hàng (trừ tồn khi xác nhận đơn hàng)
    Return = 3,                 // Khách trả hàng nhập lại kho
    AdjustmentIn = 4,           // Điều chỉnh tăng (kiểm kê thừa hoặc điều chỉnh thủ công)
    AdjustmentOut = 5,          // Điều chỉnh giảm (kiểm kê thiếu hoặc điều chỉnh thủ công)
    OrderCancellationRestock = 6, // Hoàn tồn do hủy đơn đã từng trừ kho
    ManualIssue = 7             // Xuất kho thủ công
}