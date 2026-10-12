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
        public string? FailureReason { get; private set; }
        public string? RefundReference { get; private set; }
        public DateTime? RefundedAt { get; private set; }

        public Order Order { get; private set; } = null!;
        public ICollection<PaymentEvent> Events { get; private set; } = new List<PaymentEvent>();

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

        public void MarkAsPaid(string? transactionCode = null, DateTime? paidAt = null)
        {
            if (Status == PaymentStatus.Paid)
                throw new InvalidOperationException("This payment is already marked as completed.");

            if (Status != PaymentStatus.Pending)
                throw new InvalidOperationException($"Cannot transition payment from {Status} to Paid.");

            if ((Method == PaymentMethod.BankTransfer || Method == PaymentMethod.VNPay || Method == PaymentMethod.MoMo)
                && string.IsNullOrWhiteSpace(transactionCode))
            {
                throw new ArgumentException("Transaction code is required for non-COD payment methods.", nameof(transactionCode));
            }

            Status = PaymentStatus.Paid;
            PaidAt = paidAt ?? DateTime.UtcNow;

            if (!string.IsNullOrWhiteSpace(transactionCode))
                TransactionCode = transactionCode;
        }

        public void MarkAsFailed(string? reason = null)
        {
            if (Status != PaymentStatus.Pending)
                throw new InvalidOperationException($"Cannot transition payment from {Status} to Failed.");

            Status = PaymentStatus.Failed;
            FailureReason = reason;
        }

        public void MarkAsPaidFromFailed(string transactionCode, string? note = null, DateTime? paidAt = null)
        {
            if (Status != PaymentStatus.Failed)
                throw new InvalidOperationException($"Cannot recover payment with status {Status}. Expected Failed.");
            if (string.IsNullOrWhiteSpace(transactionCode))
                throw new ArgumentException("Transaction code is required when recovering payment.", nameof(transactionCode));
            Status = PaymentStatus.Paid;
            TransactionCode = transactionCode;
            PaidAt = paidAt ?? DateTime.UtcNow;
            FailureReason = note;
        }

        public void MarkAsRefunded(string refundReference, DateTime? refundedAt = null)
        {
            if (Status != PaymentStatus.Paid)
                throw new InvalidOperationException($"Cannot refund payment with status {Status}. Only Paid payments can be refunded.");

            if (string.IsNullOrWhiteSpace(refundReference))
                throw new ArgumentException("Refund reference is required.", nameof(refundReference));

            Status = PaymentStatus.Refunded;
            RefundReference = refundReference;
            RefundedAt = refundedAt ?? DateTime.UtcNow;
        }
    }
}