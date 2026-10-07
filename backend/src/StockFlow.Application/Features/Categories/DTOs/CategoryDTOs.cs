namespace StockFlow.Application.Features.Categories.DTOs;

public record CategoryDto(
    int Id, 
    string Name, 
    string? Description, 
    bool IsActive, 
    DateTime CreatedAt, 
    DateTime? UpdatedAt
);

public record CreateCategoryRequest(
    string Name, 
    string? Description
);

public record UpdateCategoryRequest(
    string Name, 
    string? Description
);

public record CategoryListQuery(
    string? SearchTerm,
    bool? IsActive,
    int PageIndex = 1,
    int PageSize = 10
);
