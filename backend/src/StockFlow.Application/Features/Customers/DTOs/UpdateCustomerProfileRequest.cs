namespace StockFlow.Application.Features.Customers.DTOs;

public class UpdateCustomerProfileRequest
{
    public string FullName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
}
