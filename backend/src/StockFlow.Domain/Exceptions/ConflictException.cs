// Xung đột dữ liệu (stock hết, trùng SKU...)

namespace StockFlow.Domain.Exceptions
{
    public class ConflictException : DomainException
    {
        public ConflictException(string message) : base(message){}
    }
}