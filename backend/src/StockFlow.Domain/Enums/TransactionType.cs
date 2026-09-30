namespace StockFlow.Domain.Enums;

public enum TransactionType
{
    Import = 1,         // Nhập kho
    Sale = 2,           // Xuất kho bán hàng
    Return = 3,         // Khách trả hàng nhập lại kho
    AdjustmentIn = 4,   // Điều chỉnh tăng (kiểm kê thừa)
    AdjustmentOut = 5   // Điều chỉnh giảm (kiểm kê thiếu/hỏng)
}