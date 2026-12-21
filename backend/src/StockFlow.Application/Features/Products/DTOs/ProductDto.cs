namespace StockFlow.Application.Features.Products.DTOs;

public record ProductDto(
    int Id,
    string SKU,
    string Name,
    string? Description,
    decimal SellingPrice,
    decimal CostPrice,
    bool IsActive,
    int CategoryId,
    string CategoryName,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    string? ImageUrl = null,
    string? Unit = null,
    string? Barcode = null,
    int AvailableQuantity = 0,
    bool IsInStock = true
);
