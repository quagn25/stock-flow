using System.Collections.Generic;

namespace StockFlow.Application.Features.Excel.DTOs;

public record ProductExportDto(
    int Id,
    string SKU,
    string Name,
    string CategoryName,
    decimal CostPrice,
    decimal SellingPrice,
    string Unit,
    string Barcode,
    int CurrentStock,
    bool IsActive
);

public record InventoryExportDto(
    int ProductId,
    string SKU,
    string ProductName,
    string CategoryName,
    int Quantity,
    int MinimumStock,
    string StockStatus
);

public record ProductImportErrorDto(
    int RowNumber,
    string SKU,
    string ErrorMessage
);

public class ProductImportResultDto
{
    public int TotalRows { get; set; }
    public int CreatedCount { get; set; }
    public int UpdatedCount { get; set; }
    public int FailedCount => Errors.Count;
    public List<ProductImportErrorDto> Errors { get; set; } = new();
}
