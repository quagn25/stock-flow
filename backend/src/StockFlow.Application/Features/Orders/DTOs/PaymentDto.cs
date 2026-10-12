using System;
using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.DTOs
{
    public class PaymentDto
    {
        public long Id { get; set; }
        public PaymentMethod Method { get; set; }
        public PaymentStatus Status { get; set; }
        public decimal Amount { get; set; }
        public string? TransactionCode { get; set; }
        public DateTime? PaidAt { get; set; }
    }
}
