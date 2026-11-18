namespace StockFlow.Application.Features.Inventory.DTOs;

public class LowStockQuery
{
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
