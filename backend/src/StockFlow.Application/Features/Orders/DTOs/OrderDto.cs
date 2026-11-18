using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.DTOs
{
    public class OrderDto
    {
        public long Id { get; set; }
        public string OrderCode { get; set; } = string.Empty;
        public int CustomerId { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public OrderStatus Status { get; set; }
        
        public decimal SubTotal { get; set; }
        public decimal ShippingFee { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public string? CouponCode { get; set; }

        public string RecipientName { get; set; } = string.Empty;
        public string RecipientPhone { get; set; } = string.Empty;
        public string ShippingAddress { get; set; } = string.Empty;

        // Thông tin vận chuyển (Giai đoạn 2)
        public string? CarrierName { get; set; }
        public string? TrackingCode { get; set; }
        public DateTime? EstimatedDeliveryDate { get; set; }
        public string? ShippingNotes { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public List<OrderItemDto> Items { get; set; } = new();
        public PaymentDto? Payment { get; set; }
        public List<string> AllowedActions { get; set; } = new();
    }
}
