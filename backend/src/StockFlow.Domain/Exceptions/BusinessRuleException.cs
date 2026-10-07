namespace StockFlow.Domain.Exceptions;

// Vi phạm quy tắc nghiệp vụ
public class BusinessRuleException(string message) : DomainException(message){}