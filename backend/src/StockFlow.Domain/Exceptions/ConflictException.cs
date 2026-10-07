namespace StockFlow.Domain.Exceptions;

// Xung đột dữ liệu (stock hết, trùng SKU...)
public class ConflictException(string message) : DomainException(message)
{
}