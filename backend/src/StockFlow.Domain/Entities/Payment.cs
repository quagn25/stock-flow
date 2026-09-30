namespace StockFlow.Domain.Entities
{
    public class Payment : BaseEntity<int>
    {
        public int OrderId { get; private set; }
        public string Method { get; private set; } = string.Empty;
        public string Status { get; private set; } = string.Empty;
        public decimal Amount { get; private set; }
        public string? TransactionCode { get; private set; } 
        public DateTime? PaidAt { get; private set; }

        // Navigation property trỏ về Order
        public Order Order { get; private set; } = null!;

        // Constructor rỗng cho EF Core
        private Payment() { }

        // Constructor để tạo mới Payment
        public Payment(int orderId, string method, decimal amount, string? transactionCode = null)
        {
            if (orderId <= 0) throw new ArgumentException("Invalid OrderId", nameof(orderId));
            if (string.IsNullOrWhiteSpace(method)) throw new ArgumentException("Payment method is required", nameof(method));
            if (amount <= 0) throw new ArgumentException("Amount must be greater than zero", nameof(amount));

            OrderId = orderId;
            Method = method;
            Amount = amount;
            TransactionCode = transactionCode;
            
            Status = "Pending"; // Mặc định khi mới tạo là Chờ thanh toán
        }

        // --- CÁC HÀM XỬ LÝ NGHIỆP VỤ (BEHAVIOR) ---

        public void MarkAsPaid(string? transactionCode = null)
        {
            if (Status == "Completed") 
                throw new InvalidOperationException("This payment is already marked as completed.");

            Status = "Completed";
            PaidAt = DateTime.UtcNow;
            
            if (!string.IsNullOrWhiteSpace(transactionCode))
            {
                TransactionCode = transactionCode;
            }
        }

        public void MarkAsFailed()
        {
            Status = "Failed";
        }
    }
}