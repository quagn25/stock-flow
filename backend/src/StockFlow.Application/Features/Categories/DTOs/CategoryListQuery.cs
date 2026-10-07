namespace StockFlow.Application.Features.Categories.DTOs;

public record CategoryListQuery(
    string? SearchTerm,
    bool? IsActive,
    int PageIndex = 1,
    int PageSize = 10
);
