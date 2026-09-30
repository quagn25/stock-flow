
namespace StockFlow.Domain.Exceptions
{
   // BASE: tất cả lỗi domain kế thừa từ đây
    public abstract class DomainException : Exception
    {
        protected DomainException(string message) : base(message) { }
    }
}