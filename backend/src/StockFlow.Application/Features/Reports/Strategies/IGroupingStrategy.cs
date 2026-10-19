using System.Globalization;
using StockFlow.Application.Features.Reports.DTOs;

namespace StockFlow.Application.Features.Reports.Strategies;

public interface IGroupingStrategy
{
    string FormatPeriodKey(DateTime date);
}

public class DayGroupingStrategy : IGroupingStrategy
{
    public string FormatPeriodKey(DateTime date) => date.ToString("yyyy-MM-dd");
}

public class WeekGroupingStrategy : IGroupingStrategy
{
    public string FormatPeriodKey(DateTime date)
    {
        var year = ISOWeek.GetYear(date);
        var week = ISOWeek.GetWeekOfYear(date);
        return $"{year}-W{week:D2}";
    }
}

public class MonthGroupingStrategy : IGroupingStrategy
{
    public string FormatPeriodKey(DateTime date) => date.ToString("yyyy-MM");
}

public class QuarterGroupingStrategy : IGroupingStrategy
{
    public string FormatPeriodKey(DateTime date)
    {
        var quarter = (date.Month - 1) / 3 + 1;
        return $"{date.Year}-Q{quarter}";
    }
}

public class YearGroupingStrategy : IGroupingStrategy
{
    public string FormatPeriodKey(DateTime date) => date.ToString("yyyy");
}

public static class GroupingStrategyFactory
{
    public static IGroupingStrategy Create(GroupByPeriod period)
    {
        return period switch
        {
            GroupByPeriod.Day => new DayGroupingStrategy(),
            GroupByPeriod.Week => new WeekGroupingStrategy(),
            GroupByPeriod.Month => new MonthGroupingStrategy(),
            GroupByPeriod.Quarter => new QuarterGroupingStrategy(),
            GroupByPeriod.Year => new YearGroupingStrategy(),
            _ => new DayGroupingStrategy()
        };
    }
}
