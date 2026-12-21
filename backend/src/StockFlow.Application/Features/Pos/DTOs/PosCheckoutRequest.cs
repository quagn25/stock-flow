using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Pos.DTOs;

public class PosCheckoutRequest
{
    public int? CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public string? CustomerPhone { get; set; }
    public List<PosCheckoutItemRequest> Items { get; set; } = new();
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Cash;
    public decimal CustomerPaidAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public string? TransactionCode { get; set; }
    public string? Note { get; set; }
    public string? IdempotencyKey { get; set; }
}

public class PosCheckoutItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal? UnitPrice { get; set; }
}
