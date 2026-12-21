using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Orders.DTOs
{
    public class CreateOrderRequest
    {
        // Tạm thời để đơn giản, khách hàng chỉ truyền CustomerAddressId
        public int CustomerAddressId { get; set; }
        
        public PaymentMethod PaymentMethod { get; set; }

        public string? CouponCode { get; set; }

        public string? Note { get; set; }
        
        // Hoặc truyền danh sách sản phẩm. 
        // Trong hệ thống bán hàng thực tế sẽ có Cart, nhưng để làm nhanh ta có thể truyền thẳng danh sách.
        public List<CreateOrderItemRequest> Items { get; set; } = new();
    }

    public class CreateOrderItemRequest
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
    }
}
