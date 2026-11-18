namespace StockFlow.Domain.Exceptions;

// BASE: tất cả lỗi domain kế thừa từ đây
#pragma warning disable 
public abstract class DomainException(string message) : Exception(message) { };