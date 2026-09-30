// Vi phạm quy tắc nghiệp vụ 
namespace StockFlow.Domain.Exceptions
{
    public class BusinessRuleException : DomainException
    {
        public BusinessRuleException(string message) : base(message){}
    }
}