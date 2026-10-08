using StockFlow.Domain.Enums;

namespace StockFlow.Domain.Entities
{
    public class Payment : BaseEntity<long>
    {
        public long OrderId { get; private set; }
        public PaymentMethod Method { get; private set; }
        public PaymentStatus Status { get; private set; }
        public decimal Amount { get; private set; }
        public string? TransactionCode { get; private set; }
        public DateTime? PaidAt { get; private set; }

        public Order Order { get; private set; } = null!;

        private Payment() { }

        public Payment(long orderId, PaymentMethod method, decimal amount)
        {
            if (orderId < 0) throw new ArgumentException("Invalid OrderId", nameof(orderId));
            if (amount <= 0) throw new ArgumentException("Amount must be greater than zero", nameof(amount));

            OrderId = orderId;
            Method = method;
            Amount = amount;
            Status = PaymentStatus.Pending;
        }

        public void MarkAsPaid(string? transactionCode = null)
        {
            if (Status == PaymentStatus.Paid)
                throw new InvalidOperationException("This payment is already marked as completed.");

            Status = PaymentStatus.Paid;
            PaidAt = DateTime.UtcNow;

            if (!string.IsNullOrWhiteSpace(transactionCode))
                TransactionCode = transactionCode;
        }

        public void MarkAsFailed()
        {
            Status = PaymentStatus.Failed;
        }
    }
}