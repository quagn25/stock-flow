using StockFlow.Domain.Enums;

namespace StockFlow.Application.Features.Inventory.DTOs;

public class InventoryTransactionQuery
{
    private int _pageIndex = 1;

    public int PageIndex
    {
        get => _pageIndex;
        set => _pageIndex = value > 0 ? value : 1;
    }

    public int PageNumber
    {
        get => _pageIndex;
        set => _pageIndex = value > 0 ? value : 1;
    }

    public int PageSize { get; set; } = 20;
    public string? Search { get; set; }
    public int? ProductId { get; set; }
    public TransactionType? Type { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public Guid? CreatedByUserId { get; set; }
    public long? OrderId { get; set; }
    public long? PurchaseOrderId { get; set; }
}
