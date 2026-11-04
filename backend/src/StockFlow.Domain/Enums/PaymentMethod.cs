namespace StockFlow.Domain.Enums;

public enum PaymentMethod
{
    COD = 1,           // Thanh toán khi nhận hàng (Cash on Delivery)
    VNPay = 2,         // Thanh toán qua cổng VNPay
    MoMo = 3,          // Thanh toán qua ví MoMo
    BankTransfer = 4,  // Chuyển khoản ngân hàng trực tiếp
    Cash = 5           // Tiền mặt tại quầy (POS)
}
