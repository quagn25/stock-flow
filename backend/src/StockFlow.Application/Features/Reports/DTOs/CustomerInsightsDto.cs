namespace StockFlow.Application.Features.Reports.DTOs;

public class TopCustomerItem
{
    public int CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal TotalSpent { get; set; }
}

public class CustomerInsightsDto
{
    public int TotalCustomers { get; set; }
    public int NewCustomersInPeriod { get; set; }
    public decimal AverageOrdersPerCustomer { get; set; }
    public IEnumerable<TopCustomerItem> TopCustomers { get; set; } = [];
}
