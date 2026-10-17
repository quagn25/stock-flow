namespace StockFlow.Application.Common.Models;

// Record → value equality tự động, immutable
public record Error(string Code, string Description)
{
    public static readonly Error None = new(string.Empty, string.Empty);

    // Factory methods → Factory Method Pattern
    public static Error NotFound(string code, string desc) 
        => new($"NotFound.{code}", desc);
    
    public static Error Validation(string code, string desc) 
        => new($"Validation.{code}", desc);
    
    public static Error Conflict(string code, string desc) 
        => new($"Conflict.{code}", desc);
    
    public static Error Unauthorized(string code, string desc) 
        => new($"Unauthorized.{code}", desc);
    
    public static Error Forbidden(string code, string desc) 
        => new($"Forbidden.{code}", desc);

    public static Error Failure(string code, string desc) 
        => new($"Failure.{code}", desc);
}
