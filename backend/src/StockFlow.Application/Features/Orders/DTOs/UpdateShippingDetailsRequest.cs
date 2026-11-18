namespace StockFlow.Application.Features.Orders.DTOs;

public class UpdateShippingDetailsRequest
{
    public string? CarrierName { get; set; }
    public string? TrackingCode { get; set; }
    public DateTime? EstimatedDeliveryDate { get; set; }
    public string? ShippingNotes { get; set; }
}
