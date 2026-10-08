namespace StockFlow.Application.Features.Customers.DTOs;

public class CustomerListQuery
{
    public string? SearchTerm { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}
