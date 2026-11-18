namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryListQuery
{
    public int PageIndex { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? SearchTerm { get; set; } // Tìm theo SKU hoặc Tên
    public bool? LowStockOnly { get; set; } // Lọc sắp hết hàng
}
