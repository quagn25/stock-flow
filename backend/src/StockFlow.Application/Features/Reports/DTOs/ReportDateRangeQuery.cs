namespace StockFlow.Application.Features.Reports.DTOs;

public enum GroupByPeriod
{
    Day = 1,
    Week = 2,
    Month = 3,
    Quarter = 4,
    Year = 5
}

public class ReportDateRangeQuery
{
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public GroupByPeriod GroupBy { get; set; } = GroupByPeriod.Day;
}
