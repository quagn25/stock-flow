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
