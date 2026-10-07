namespace StockFlow.Domain.Exceptions;

// BASE: tất cả lỗi domain kế thừa từ đây
public abstract class DomainException(string message) : Exception(message)
{
}