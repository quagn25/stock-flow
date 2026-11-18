namespace StockFlow.Application.Features.Reports.DTOs;

public class PurchaseBySupplierItem
{
    public int SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal TotalAmount { get; set; }
}

public class PurchaseSummaryDto
{
    public int TotalPurchaseOrders { get; set; }
    public decimal TotalPurchaseAmount { get; set; }
    public int ReceivedCount { get; set; }
    public int PendingCount { get; set; }
    public IEnumerable<PurchaseBySupplierItem> BySupplier { get; set; } = [];
}
