namespace StockFlow.Application.Features.Categories.DTOs;

public record CategoryDto(
    int Id, 
    string Name, 
    string? Description, 
    bool IsActive, 
    DateTime CreatedAt, 
    DateTime? UpdatedAt
);
