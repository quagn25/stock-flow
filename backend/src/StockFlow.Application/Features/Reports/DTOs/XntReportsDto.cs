using System;
using System.Collections.Generic;

namespace StockFlow.Application.Features.Reports.DTOs;

public class MonthlyXntDataPoint
{
    public string Month { get; set; } = string.Empty; // e.g. "T10/26"
    public decimal InflowValue { get; set; }           // Nhập kho
    public decimal OutflowValue { get; set; }          // Xuất kho
    public decimal GrossProfit { get; set; }           // Lãi gộp
}

public class MonthlyXntComboDto
{
    public decimal TotalInflow12Months { get; set; }
    public decimal TotalOutflow12Months { get; set; }
    public decimal TotalGrossProfit12Months { get; set; }
    public List<MonthlyXntDataPoint> DataPoints { get; set; } = new();
}

public class CategoryDistributionItem
{
    public int CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public decimal TotalValue { get; set; }
    public double Percentage { get; set; }
}

public class CategoryDistributionDto
{
    public decimal GrandTotalValue { get; set; }
    public int GrandTotalQuantity { get; set; }
    public List<CategoryDistributionItem> Items { get; set; } = new();
}

public class RecentTransactionItem
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Type { get; set; } = "in"; // "in" or "out"
    public string PartnerName { get; set; } = string.Empty;
    public int ItemCount { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class XntReportQuery
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int? CategoryId { get; set; }
    public string? SearchTerm { get; set; }
}

public class XntReportItemDto
{
    public int ProductId { get; set; }
    public string ProductCode { get; set; } = string.Empty; // SKU
    public string ProductName { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public string Unit { get; set; } = "Kg";
    public decimal CostPrice { get; set; }
    public decimal SellingPrice { get; set; }

    // Tồn đầu kỳ
    public int BeginningQuantity { get; set; }
    public decimal BeginningValue { get; set; }

    // Nhập trong kỳ
    public int InflowQuantity { get; set; }
    public decimal InflowValue { get; set; }

    // Xuất trong kỳ
    public int OutflowQuantity { get; set; }
    public decimal OutflowValue { get; set; }    // Giá vốn xuất
    public decimal OutflowRevenue { get; set; }  // Doanh thu xuất

    // Tồn cuối kỳ
    public int EndingQuantity { get; set; }
    public decimal EndingValue { get; set; }

    // Lãi gộp & tỷ suất
    public decimal GrossProfit { get; set; }
    public double GrossProfitMargin { get; set; }
}

public class XntSummaryReportDto
{
    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }
    public int TotalProducts { get; set; }

    // Flowcard 4 Khối Cân Bằng (Tồn đầu + Nhập - Xuất = Tồn cuối)
    public int TotalBeginningQuantity { get; set; }
    public decimal TotalBeginningValue { get; set; }

    public int TotalInflowQuantity { get; set; }
    public decimal TotalInflowValue { get; set; }

    public int TotalOutflowQuantity { get; set; }
    public decimal TotalOutflowValue { get; set; }
    public decimal TotalOutflowRevenue { get; set; }

    public int TotalEndingQuantity { get; set; }
    public decimal TotalEndingValue { get; set; }

    // Lợi nhuận
    public decimal TotalGrossProfit { get; set; }
    public double AverageProfitMargin { get; set; }

    public List<XntReportItemDto> Items { get; set; } = new();
}
