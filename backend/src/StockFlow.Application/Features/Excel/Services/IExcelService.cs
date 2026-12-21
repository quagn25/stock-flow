using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Reports.DTOs;

namespace StockFlow.Application.Features.Excel.Services;

public interface IExcelService
{
    byte[] ExportProductsToExcel(IEnumerable<ProductExportDto> products);
    byte[] ExportInventoryToExcel(IEnumerable<InventoryExportDto> inventories);
    byte[] ExportXntReportToExcel(XntSummaryReportDto report);
    byte[] GenerateProductImportTemplate();
    Task<ProductImportResultDto> ImportProductsFromExcelAsync(Stream stream, Guid createdByUserId, CancellationToken cancellationToken = default);
}
