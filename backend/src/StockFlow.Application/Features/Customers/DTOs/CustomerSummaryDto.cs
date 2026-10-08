namespace StockFlow.Application.Features.Customers.DTOs;

public class CustomerSummaryDto
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public string CustomerCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public int TotalOrders { get; set; }
    public DateTime CreatedAt { get; set; }
}
