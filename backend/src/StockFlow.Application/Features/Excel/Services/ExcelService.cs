using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ClosedXML.Excel;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Reports.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Excel.Services;

public class ExcelService(
    IProductRepository productRepository,
    ICategoryRepository categoryRepository,
    IInventoryRepository inventoryRepository,
    IRepository<InventoryBatch, long> batchRepository,
    IUnitOfWork unitOfWork) : IExcelService
{
    public byte[] ExportProductsToExcel(IEnumerable<ProductExportDto> products)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Danh Sách Sản Phẩm");

        // Title Block
        worksheet.Cell(1, 1).Value = "HỆ THỐNG SIÊU THỊ MINI STOCKFLOW - DANH SÁCH SẢN PHẨM";
        worksheet.Range(1, 1, 1, 10).Merge();
        worksheet.Cell(1, 1).Style.Font.Bold = true;
        worksheet.Cell(1, 1).Style.Font.FontSize = 14;
        worksheet.Cell(1, 1).Style.Font.FontColor = XLColor.FromHtml("#CB4B27");
        worksheet.Cell(1, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        worksheet.Cell(2, 1).Value = $"Thời gian xuất: {DateTime.Now:dd/MM/yyyy HH:mm:ss}";
        worksheet.Range(2, 1, 2, 10).Merge();
        worksheet.Cell(2, 1).Style.Font.Italic = true;
        worksheet.Cell(2, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        // Headers
        string[] headers = [
            "Mã ID", "Mã SKU", "Tên Sản Phẩm", "Danh Mục",
            "Giá Vốn (VNĐ)", "Giá Bán (VNĐ)", "Đơn Vị Tính",
            "Mã Vạch", "Tồn Kho Hiện Tại", "Trạng Thái"
        ];

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = worksheet.Cell(4, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#6CA027");
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        }

        // Data Rows
        int rowIdx = 5;
        foreach (var p in products)
        {
            worksheet.Cell(rowIdx, 1).Value = p.Id;
            worksheet.Cell(rowIdx, 2).Value = SanitizeExcelText(p.SKU);
            worksheet.Cell(rowIdx, 3).Value = SanitizeExcelText(p.Name);
            worksheet.Cell(rowIdx, 4).Value = SanitizeExcelText(p.CategoryName);
            
            worksheet.Cell(rowIdx, 5).Value = p.CostPrice;
            worksheet.Cell(rowIdx, 5).Style.NumberFormat.Format = "#,##0";

            worksheet.Cell(rowIdx, 6).Value = p.SellingPrice;
            worksheet.Cell(rowIdx, 6).Style.NumberFormat.Format = "#,##0";

            worksheet.Cell(rowIdx, 7).Value = SanitizeExcelText(p.Unit ?? "Kg");
            worksheet.Cell(rowIdx, 8).Value = SanitizeExcelText(p.Barcode ?? "-");
            worksheet.Cell(rowIdx, 9).Value = p.CurrentStock;
            worksheet.Cell(rowIdx, 10).Value = p.IsActive ? "Đang kinh doanh" : "Tạm ngưng";

            // Formatting
            worksheet.Cell(rowIdx, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 2).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 7).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 8).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 9).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Right;
            worksheet.Cell(rowIdx, 10).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            if (!p.IsActive)
            {
                worksheet.Cell(rowIdx, 10).Style.Font.FontColor = XLColor.Red;
            }

            for (int col = 1; col <= 10; col++)
            {
                worksheet.Cell(rowIdx, col).Style.Border.OutsideBorder = XLBorderStyleValues.Hair;
            }

            rowIdx++;
        }

        worksheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    public byte[] ExportInventoryToExcel(IEnumerable<InventoryExportDto> inventories)
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Báo Cáo Tồn Kho");

        // Title Block
        worksheet.Cell(1, 1).Value = "HỆ THỐNG QUẢN LÝ KHO STOCKFLOW - BÁO CÁO TỒN KHO NÔNG SẢN";
        worksheet.Range(1, 1, 1, 7).Merge();
        worksheet.Cell(1, 1).Style.Font.Bold = true;
        worksheet.Cell(1, 1).Style.Font.FontSize = 14;
        worksheet.Cell(1, 1).Style.Font.FontColor = XLColor.FromHtml("#CB4B27");
        worksheet.Cell(1, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        worksheet.Cell(2, 1).Value = $"Thời gian xuất báo cáo: {DateTime.Now:dd/MM/yyyy HH:mm:ss}";
        worksheet.Range(2, 1, 2, 7).Merge();
        worksheet.Cell(2, 1).Style.Font.Italic = true;
        worksheet.Cell(2, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        // Headers
        string[] headers = [
            "Mã SP", "Mã SKU", "Tên Sản Phẩm", "Danh Mục",
            "Số Lượng Tồn", "Tồn Tối Thiểu", "Tình Trạng Kho"
        ];

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = worksheet.Cell(4, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#CB4B27");
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        }

        int rowIdx = 5;
        foreach (var inv in inventories)
        {
            worksheet.Cell(rowIdx, 1).Value = inv.ProductId;
            worksheet.Cell(rowIdx, 2).Value = SanitizeExcelText(inv.SKU);
            worksheet.Cell(rowIdx, 3).Value = SanitizeExcelText(inv.ProductName);
            worksheet.Cell(rowIdx, 4).Value = SanitizeExcelText(inv.CategoryName);
            worksheet.Cell(rowIdx, 5).Value = inv.Quantity;
            worksheet.Cell(rowIdx, 6).Value = inv.MinimumStock;
            worksheet.Cell(rowIdx, 7).Value = inv.StockStatus;

            worksheet.Cell(rowIdx, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 2).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            worksheet.Cell(rowIdx, 5).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Right;
            worksheet.Cell(rowIdx, 6).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Right;
            worksheet.Cell(rowIdx, 7).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            if (inv.Quantity <= 0)
            {
                worksheet.Cell(rowIdx, 7).Style.Font.FontColor = XLColor.Red;
                worksheet.Cell(rowIdx, 7).Style.Font.Bold = true;
            }
            else if (inv.Quantity <= inv.MinimumStock)
            {
                worksheet.Cell(rowIdx, 7).Style.Font.FontColor = XLColor.Orange;
                worksheet.Cell(rowIdx, 7).Style.Font.Bold = true;
            }

            for (int col = 1; col <= 7; col++)
            {
                worksheet.Cell(rowIdx, col).Style.Border.OutsideBorder = XLBorderStyleValues.Hair;
            }

            rowIdx++;
        }

        worksheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    public byte[] ExportXntReportToExcel(XntSummaryReportDto report)
    {
        using var workbook = new XLWorkbook();
        var ws = workbook.Worksheets.Add("BaoCao_XNT");

        // 1. Company and Report Header
        ws.Cell(1, 1).Value = "HỆ THỐNG QUẢN LÝ KHO SIÊU THỊ MINI STOCKFLOW";
        ws.Range(1, 1, 1, 16).Merge();
        ws.Cell(1, 1).Style.Font.Bold = true;
        ws.Cell(1, 1).Style.Font.FontSize = 11;
        ws.Cell(1, 1).Style.Font.FontColor = XLColor.FromHtml("#059669");

        ws.Cell(2, 1).Value = "BÁO CÁO TỔNG HỢP XUẤT - NHẬP - TỒN (XNT)";
        ws.Range(2, 1, 2, 16).Merge();
        ws.Cell(2, 1).Style.Font.Bold = true;
        ws.Cell(2, 1).Style.Font.FontSize = 16;
        ws.Cell(2, 1).Style.Font.FontColor = XLColor.FromHtml("#0f172a");
        ws.Cell(2, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        ws.Cell(3, 1).Value = $"Kỳ báo cáo: Từ ngày {report.FromDate:dd/MM/yyyy} đến ngày {report.ToDate:dd/MM/yyyy}  |  Ngày lập: {DateTime.Now:dd/MM/yyyy HH:mm:ss}";
        ws.Range(3, 1, 3, 16).Merge();
        ws.Cell(3, 1).Style.Font.Italic = true;
        ws.Cell(3, 1).Style.Font.FontSize = 10;
        ws.Cell(3, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        // 2. Summary KPI Box (Row 5)
        ws.Cell(5, 1).Value = $"TỒN ĐẦU KỲ: {report.TotalBeginningQuantity:N0} ({report.TotalBeginningValue:N0} ₫)  |  NHẬP KỲ: {report.TotalInflowQuantity:N0} ({report.TotalInflowValue:N0} ₫)  |  XUẤT KỲ: {report.TotalOutflowQuantity:N0} (Vốn: {report.TotalOutflowValue:N0} ₫ - DT: {report.TotalOutflowRevenue:N0} ₫)  |  TỒN CUỐI: {report.TotalEndingQuantity:N0} ({report.TotalEndingValue:N0} ₫)  |  LÃI GỘP: {report.TotalGrossProfit:N0} ₫ ({report.AverageProfitMargin}%)";
        ws.Range(5, 1, 5, 16).Merge();
        ws.Cell(5, 1).Style.Font.Bold = true;
        ws.Cell(5, 1).Style.Fill.BackgroundColor = XLColor.FromHtml("#ecfdf5");
        ws.Cell(5, 1).Style.Font.FontColor = XLColor.FromHtml("#065f46");
        ws.Cell(5, 1).Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        ws.Cell(5, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        // 3. Multi-row Headers
        void StyleGroupHeader(int startCol, int endCol, string title, string bgColor)
        {
            ws.Range(6, startCol, 6, endCol).Merge();
            var c = ws.Cell(6, startCol);
            c.Value = title;
            c.Style.Font.Bold = true;
            c.Style.Font.FontSize = 10;
            c.Style.Font.FontColor = XLColor.White;
            c.Style.Fill.BackgroundColor = XLColor.FromHtml(bgColor);
            c.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            c.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        }

        StyleGroupHeader(1, 5, "THÔNG TIN HÀNG HÓA", "#1e293b");
        StyleGroupHeader(6, 7, "TỒN ĐẦU KỲ", "#2563eb");
        StyleGroupHeader(8, 9, "NHẬP TRONG KỲ", "#059669");
        StyleGroupHeader(10, 12, "XUẤT TRONG KỲ", "#ea580c");
        StyleGroupHeader(13, 14, "TỒN CUỐI KỲ", "#4f46e5");
        StyleGroupHeader(15, 16, "LÃI GỘP BÁN HÀNG", "#d97706");

        string[] subHeaders = [
            "STT", "Mã SKU", "Tên Sản Phẩm", "Danh Mục", "ĐVT",
            "Số Lượng", "Thành Tiền (₫)",
            "Số Lượng", "Thành Tiền (₫)",
            "Số Lượng", "Giá Vốn (₫)", "Doanh Thu (₫)",
            "Số Lượng", "Thành Tiền (₫)",
            "Tiền Lãi (₫)", "Tỷ Suất (%)"
        ];

        for (int i = 0; i < subHeaders.Length; i++)
        {
            var cell = ws.Cell(7, i + 1);
            cell.Value = subHeaders[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontSize = 9.5;
            cell.Style.Font.FontColor = XLColor.FromHtml("#334155");
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#f1f5f9");
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        }

        // 4. Data Rows
        int r = 8;
        int stt = 1;
        foreach (var item in report.Items)
        {
            ws.Cell(r, 1).Value = stt++;
            ws.Cell(r, 2).Value = SanitizeExcelText(item.ProductCode);
            ws.Cell(r, 3).Value = SanitizeExcelText(item.ProductName);
            ws.Cell(r, 4).Value = SanitizeExcelText(item.CategoryName);
            ws.Cell(r, 5).Value = SanitizeExcelText(item.Unit);

            ws.Cell(r, 6).Value = item.BeginningQuantity;
            ws.Cell(r, 7).Value = item.BeginningValue;

            ws.Cell(r, 8).Value = item.InflowQuantity;
            ws.Cell(r, 9).Value = item.InflowValue;

            ws.Cell(r, 10).Value = item.OutflowQuantity;
            ws.Cell(r, 11).Value = item.OutflowValue;
            ws.Cell(r, 12).Value = item.OutflowRevenue;

            ws.Cell(r, 13).Value = item.EndingQuantity;
            ws.Cell(r, 14).Value = item.EndingValue;

            ws.Cell(r, 15).Value = item.GrossProfit;
            ws.Cell(r, 16).Value = item.GrossProfitMargin / 100.0;

            ws.Cell(r, 1).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            ws.Cell(r, 2).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            ws.Cell(r, 5).Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            ws.Cell(r, 6).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 8).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 10).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 13).Style.NumberFormat.Format = "#,##0";

            ws.Cell(r, 7).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 9).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 11).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 12).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 14).Style.NumberFormat.Format = "#,##0";
            ws.Cell(r, 15).Style.NumberFormat.Format = "#,##0";

            ws.Cell(r, 16).Style.NumberFormat.Format = "0.0%";

            if (r % 2 == 1)
            {
                ws.Range(r, 1, r, 16).Style.Fill.BackgroundColor = XLColor.FromHtml("#f8fafc");
            }

            for (int col = 1; col <= 16; col++)
            {
                ws.Cell(r, col).Style.Border.OutsideBorder = XLBorderStyleValues.Hair;
            }

            r++;
        }

        // 5. Total Row
        ws.Range(r, 1, r, 5).Merge();
        var totCell = ws.Cell(r, 1);
        totCell.Value = "TỔNG CỘNG";
        totCell.Style.Font.Bold = true;
        totCell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

        ws.Cell(r, 6).Value = report.TotalBeginningQuantity;
        ws.Cell(r, 7).Value = report.TotalBeginningValue;
        ws.Cell(r, 8).Value = report.TotalInflowQuantity;
        ws.Cell(r, 9).Value = report.TotalInflowValue;
        ws.Cell(r, 10).Value = report.TotalOutflowQuantity;
        ws.Cell(r, 11).Value = report.TotalOutflowValue;
        ws.Cell(r, 12).Value = report.TotalOutflowRevenue;
        ws.Cell(r, 13).Value = report.TotalEndingQuantity;
        ws.Cell(r, 14).Value = report.TotalEndingValue;
        ws.Cell(r, 15).Value = report.TotalGrossProfit;
        ws.Cell(r, 16).Value = report.AverageProfitMargin / 100.0;

        ws.Cell(r, 6).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 7).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 8).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 9).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 10).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 11).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 12).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 13).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 14).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 15).Style.NumberFormat.Format = "#,##0";
        ws.Cell(r, 16).Style.NumberFormat.Format = "0.0%";

        var totalRange = ws.Range(r, 1, r, 16);
        totalRange.Style.Font.Bold = true;
        totalRange.Style.Fill.BackgroundColor = XLColor.FromHtml("#e2e8f0");
        totalRange.Style.Border.TopBorder = XLBorderStyleValues.Thin;
        totalRange.Style.Border.BottomBorder = XLBorderStyleValues.Double;

        ws.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    public byte[] GenerateProductImportTemplate()
    {
        using var workbook = new XLWorkbook();
        var worksheet = workbook.Worksheets.Add("Mau_Nhap_SanPham");

        string[] headers = [
            "Mã SKU (*)", "Tên Sản Phẩm (*)", "Tên Danh Mục (*)",
            "Giá Vốn (*)", "Giá Bán (*)", "Đơn Vị Tính",
            "Mã Vạch", "Tồn Kho Ban Đầu", "Tồn Kho Tối Thiểu",
            "Mô Tả", "Link Ảnh"
        ];

        for (int i = 0; i < headers.Length; i++)
        {
            var cell = worksheet.Cell(1, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#6CA027");
            cell.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;
            cell.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
        }

        // Sample Row 1
        worksheet.Cell(2, 1).Value = "SF-RAU-001";
        worksheet.Cell(2, 2).Value = "Cải Bó Xôi Hữu Cơ Đà Lạt";
        worksheet.Cell(2, 3).Value = "Rau Củ Tươi";
        worksheet.Cell(2, 4).Value = 20000;
        worksheet.Cell(2, 5).Value = 32000;
        worksheet.Cell(2, 6).Value = "Kg";
        worksheet.Cell(2, 7).Value = "8938501234567";
        worksheet.Cell(2, 8).Value = 50;
        worksheet.Cell(2, 9).Value = 10;
        worksheet.Cell(2, 10).Value = "Rau sạch canh tác chuẩn VietGAP không thuốc BVTV";
        worksheet.Cell(2, 11).Value = "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=500";

        // Sample Row 2
        worksheet.Cell(3, 1).Value = "SF-QUA-002";
        worksheet.Cell(3, 2).Value = "Táo Fuji Hữu Cơ Nhập Khẩu";
        worksheet.Cell(3, 3).Value = "Trái Cây Tươi";
        worksheet.Cell(3, 4).Value = 65000;
        worksheet.Cell(3, 5).Value = 89000;
        worksheet.Cell(3, 6).Value = "Hộp";
        worksheet.Cell(3, 7).Value = "8938507654321";
        worksheet.Cell(3, 8).Value = 30;
        worksheet.Cell(3, 9).Value = 5;
        worksheet.Cell(3, 10).Value = "Táo giòn ngọt thanh, giàu vitamin C và chất xơ";
        worksheet.Cell(3, 11).Value = "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=500";

        // Format sample numbers
        worksheet.Cell(2, 4).Style.NumberFormat.Format = "#,##0";
        worksheet.Cell(2, 5).Style.NumberFormat.Format = "#,##0";
        worksheet.Cell(3, 4).Style.NumberFormat.Format = "#,##0";
        worksheet.Cell(3, 5).Style.NumberFormat.Format = "#,##0";

        worksheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    private const long MaxUncompressedExcelBytes = 50L * 1024 * 1024; // 50 MB

    private static bool IsSafeUncompressedZip(Stream stream, out string? errorMessage)
    {
        errorMessage = null;
        if (!stream.CanSeek) return true;

        var originalPos = stream.Position;
        try
        {
            using var archive = new System.IO.Compression.ZipArchive(stream, System.IO.Compression.ZipArchiveMode.Read, leaveOpen: true);
            long totalBytes = 0;
            foreach (var entry in archive.Entries)
            {
                totalBytes += entry.Length;
                if (totalBytes > MaxUncompressedExcelBytes)
                {
                    errorMessage = "File Excel giải nén vượt quá giới hạn an toàn (50 MB).";
                    return false;
                }
            }
            return true;
        }
        catch (InvalidDataException)
        {
            errorMessage = "File Excel không hợp lệ hoặc bị hỏng.";
            return false;
        }
        finally
        {
            stream.Position = originalPos;
        }
    }

    private static bool IsAllowedImageUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        var trimmed = url.Trim();
        if (trimmed.StartsWith("/", StringComparison.Ordinal) && !trimmed.StartsWith("//", StringComparison.Ordinal))
            return true;
        if (Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
            return uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps;
        return false;
    }

    public async Task<ProductImportResultDto> ImportProductsFromExcelAsync(
        Stream stream,
        Guid createdByUserId,
        CancellationToken cancellationToken = default)
    {
        var result = new ProductImportResultDto();

        if (!IsSafeUncompressedZip(stream, out var zipError))
        {
            result.Errors.Add(new ProductImportErrorDto(0, "", zipError ?? "File Excel không hợp lệ."));
            return result;
        }

        using var workbook = new XLWorkbook(stream);
        var worksheet = workbook.Worksheets.FirstOrDefault();

        if (worksheet == null)
        {
            result.Errors.Add(new ProductImportErrorDto(0, "", "File Excel không chứa bất kỳ sheet dữ liệu nào."));
            return result;
        }

        // Fetch categories cache
        var allCategories = (await categoryRepository.GetAllAsync(cancellationToken)).ToList();
        var defaultCategory = allCategories.FirstOrDefault(c => c.IsActive) ?? allCategories.FirstOrDefault();

        // Process rows starting from row 2 (cap max 5000 rows to prevent DoS)
        int lastRow = worksheet.LastRowUsed()?.RowNumber() ?? 1;
        if (lastRow > 5001)
        {
            result.Errors.Add(new ProductImportErrorDto(0, "", "File Excel vượt quá giới hạn tối đa 5.000 dòng dữ liệu."));
            return result;
        }

        for (int row = 2; row <= lastRow; row++)
        {
            var skuVal = worksheet.Cell(row, 1).GetString().Trim();
            var nameVal = worksheet.Cell(row, 2).GetString().Trim();
            var catNameVal = worksheet.Cell(row, 3).GetString().Trim();
            var costCell = worksheet.Cell(row, 4);
            var priceCell = worksheet.Cell(row, 5);
            var unitVal = worksheet.Cell(row, 6).GetString().Trim();
            var barcodeVal = worksheet.Cell(row, 7).GetString().Trim();
            var stockCell = worksheet.Cell(row, 8);
            var minStockCell = worksheet.Cell(row, 9);
            var descVal = worksheet.Cell(row, 10).GetString().Trim();
            var imgVal = worksheet.Cell(row, 11).GetString().Trim();

            // Skip completely empty rows
            if (string.IsNullOrWhiteSpace(skuVal) && string.IsNullOrWhiteSpace(nameVal))
            {
                continue;
            }

            result.TotalRows++;

            // Validations
            if (string.IsNullOrWhiteSpace(skuVal))
            {
                result.Errors.Add(new ProductImportErrorDto(row, "", "Mã SKU không được để trống."));
                continue;
            }

            if (string.IsNullOrWhiteSpace(nameVal))
            {
                result.Errors.Add(new ProductImportErrorDto(row, skuVal, "Tên sản phẩm không được để trống."));
                continue;
            }

            if (!TryReadDecimal(priceCell, out decimal sellingPrice) || sellingPrice < 0)
            {
                result.Errors.Add(new ProductImportErrorDto(row, skuVal, $"Giá bán '{priceCell.GetString().Trim()}' không hợp lệ (phải là số >= 0)."));
                continue;
            }

            decimal costPrice = 0m;
            if (!costCell.IsEmpty() && !string.IsNullOrWhiteSpace(costCell.GetString()))
            {
                if (!TryReadDecimal(costCell, out costPrice) || costPrice < 0)
                {
                    result.Errors.Add(new ProductImportErrorDto(row, skuVal, $"Giá vốn '{costCell.GetString().Trim()}' không hợp lệ (phải là số >= 0)."));
                    continue;
                }
            }

            int initialStock = 0;
            if (!stockCell.IsEmpty() && !string.IsNullOrWhiteSpace(stockCell.GetString()))
            {
                if (!TryReadInt(stockCell, out int parsedStock) || parsedStock < 0)
                {
                    result.Errors.Add(new ProductImportErrorDto(row, skuVal, $"Tồn kho ban đầu '{stockCell.GetString().Trim()}' không hợp lệ (phải là số nguyên >= 0)."));
                    continue;
                }
                initialStock = parsedStock;
            }

            int minStock = 5;
            if (!minStockCell.IsEmpty() && !string.IsNullOrWhiteSpace(minStockCell.GetString()))
            {
                if (!TryReadInt(minStockCell, out int parsedMin) || parsedMin < 0)
                {
                    result.Errors.Add(new ProductImportErrorDto(row, skuVal, $"Tồn tối thiểu '{minStockCell.GetString().Trim()}' không hợp lệ (phải là số nguyên >= 0)."));
                    continue;
                }
                minStock = parsedMin;
            }

            if (!IsAllowedImageUrl(imgVal))
            {
                result.Errors.Add(new ProductImportErrorDto(row, skuVal, "URL hình ảnh không hợp lệ (chỉ chấp nhận http://, https:// hoặc đường dẫn tương đối '/')."));
                continue;
            }

            // Category Matching
            var matchedCategory = allCategories.FirstOrDefault(c => 
                string.Equals(c.Name, catNameVal, StringComparison.OrdinalIgnoreCase));

            if (matchedCategory == null)
            {
                if (!string.IsNullOrWhiteSpace(catNameVal))
                {
                    // Auto-create Category if not existing
                    matchedCategory = new Category(catNameVal, $"Danh mục tạo tự động từ Excel: {catNameVal}");
                    await categoryRepository.AddAsync(matchedCategory, cancellationToken);
                    await unitOfWork.SaveChangesAsync(cancellationToken);
                    allCategories.Add(matchedCategory);
                }
                else
                {
                    matchedCategory = defaultCategory;
                }
            }

            if (matchedCategory == null)
            {
                result.Errors.Add(new ProductImportErrorDto(row, skuVal, "Không thể xác định danh mục cho sản phẩm."));
                continue;
            }

            var skuUpper = skuVal.ToUpperInvariant();

            // Check if product exists
            var existingProduct = await productRepository.FirstOrDefaultAsync(
                p => p.SKU == skuUpper, cancellationToken);

            if (existingProduct != null)
            {
                // Update product information
                existingProduct.UpdateInformation(
                    name: nameVal,
                    sellingPrice: sellingPrice,
                    costPrice: costPrice,
                    categoryId: matchedCategory.Id,
                    description: string.IsNullOrWhiteSpace(descVal) ? existingProduct.Description : descVal,
                    imageUrl: string.IsNullOrWhiteSpace(imgVal) ? existingProduct.ImageUrl : imgVal,
                    unit: string.IsNullOrWhiteSpace(unitVal) ? existingProduct.Unit : unitVal,
                    barcode: string.IsNullOrWhiteSpace(barcodeVal) ? existingProduct.Barcode : barcodeVal
                );

                productRepository.Update(existingProduct);

                // Update inventory min stock
                var inv = await inventoryRepository.GetByProductIdAsync(existingProduct.Id, cancellationToken);
                if (inv != null)
                {
                    inv.UpdateMinimumStock(minStock);
                    inventoryRepository.Update(inv);
                }

                result.UpdatedCount++;
            }
            else
            {
                // Create new Product
                var newProduct = new Product(
                    sku: skuUpper,
                    name: nameVal,
                    sellingPrice: sellingPrice,
                    costPrice: costPrice,
                    categoryId: matchedCategory.Id,
                    description: string.IsNullOrWhiteSpace(descVal) ? null : descVal,
                    imageUrl: string.IsNullOrWhiteSpace(imgVal) ? null : imgVal,
                    unit: string.IsNullOrWhiteSpace(unitVal) ? "Kg" : unitVal,
                    barcode: string.IsNullOrWhiteSpace(barcodeVal) ? null : barcodeVal
                );

                await productRepository.AddAsync(newProduct, cancellationToken);
                await unitOfWork.SaveChangesAsync(cancellationToken);

                // Create associated Inventory record
                var newInventory = new DomainInventory(newProduct.Id, minimumStock: minStock);
                if (initialStock > 0)
                {
                    newInventory.AddStock(initialStock);

                    // Tạo lô hàng mặc định để đồng bộ luồng xuất kho FEFO
                    var initBatchNumber = BuildInitialBatchNumber(newProduct.SKU);
                    var batch = new InventoryBatch(
                        productId: newProduct.Id,
                        batchNumber: initBatchNumber,
                        quantity: initialStock,
                        unitCost: costPrice,
                        manufacturingDate: DateTime.UtcNow.Date,
                        expiryDate: null);
                    await batchRepository.AddAsync(batch, cancellationToken);
                    await unitOfWork.SaveChangesAsync(cancellationToken);

                    var transaction = new InventoryTransaction(
                        productId: newProduct.Id,
                        type: TransactionType.Import,
                        quantityChange: initialStock,
                        quantityAfter: initialStock,
                        createdByUserId: createdByUserId,
                        orderId: null,
                        purchaseOrderId: null,
                        note: $"Nhập kho ban đầu từ file Excel ({initBatchNumber}) cho sản phẩm {newProduct.Name}",
                        inventoryBatchId: batch.Id);
                    await inventoryRepository.AddTransactionAsync(transaction, cancellationToken);
                }

                await inventoryRepository.AddAsync(newInventory, cancellationToken);

                result.CreatedCount++;
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return result;
    }

    private static string SanitizeExcelText(string? value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;
        var first = value[0];
        if (first is '=' or '+' or '-' or '@' or '\t' or '\r')
        {
            return "'" + value;
        }
        return value;
    }

    private static string BuildInitialBatchNumber(string sku)
    {
        var compact = new string(sku.Where(char.IsLetterOrDigit).ToArray());
        var hasSpecial = sku.Any(c => !char.IsLetterOrDigit(c));
        var hashSuffix = hasSpecial
            ? "-" + Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(sku)))[..6]
            : string.Empty;
        var suffix = $"{hashSuffix}-INIT";
        var maxPrefix = 64 - 4 - suffix.Length;
        if (compact.Length > maxPrefix)
        {
            compact = compact[..maxPrefix];
        }
        return $"LOT-{compact}{suffix}";
    }

    private static bool TryReadDecimal(IXLCell cell, out decimal value)
    {
        value = 0m;
        if (cell.IsEmpty()) return false;

        if (cell.DataType == XLDataType.Number)
        {
            var d = cell.GetDouble();
            if (double.IsNaN(d) || double.IsInfinity(d) || d < (double)decimal.MinValue || d > (double)decimal.MaxValue)
                return false;
            value = Convert.ToDecimal(d);
            return true;
        }

        var raw = cell.GetString().Trim();
        if (string.IsNullOrWhiteSpace(raw)) return false;

        raw = raw.Replace("đ", "", StringComparison.OrdinalIgnoreCase)
            .Replace("₫", "")
            .Replace(" ", "");

        // Nhận diện chuẩn nghìn tiếng Việt như "25.000" hoặc "1.250.000,5" trước InvariantCulture
        if (System.Text.RegularExpressions.Regex.IsMatch(raw, @"^-?\d{1,3}(\.\d{3})+(,\d+)?$"))
        {
            return decimal.TryParse(raw, System.Globalization.NumberStyles.Number, new System.Globalization.CultureInfo("vi-VN"), out value);
        }

        if (decimal.TryParse(raw, System.Globalization.NumberStyles.Number, System.Globalization.CultureInfo.InvariantCulture, out value))
            return true;

        if (decimal.TryParse(raw, System.Globalization.NumberStyles.Number, new System.Globalization.CultureInfo("vi-VN"), out value))
            return true;

        return false;
    }

    private static bool TryReadInt(IXLCell cell, out int value)
    {
        value = 0;
        if (cell.IsEmpty()) return false;

        if (cell.DataType == XLDataType.Number)
        {
            var d = cell.GetDouble();
            if (Math.Abs(d - Math.Truncate(d)) > 1e-9) return false;
            if (d < int.MinValue || d > int.MaxValue) return false;
            value = (int)Math.Truncate(d);
            return true;
        }

        var raw = cell.GetString().Trim().Replace(" ", "");
        if (string.IsNullOrWhiteSpace(raw)) return false;

        // Chỉ chấp nhận số nguyên thuần hoặc nhóm hàng nghìn chuẩn (từ chối "10.5")
        if (System.Text.RegularExpressions.Regex.IsMatch(raw, @"^-?\d+$"))
        {
            return int.TryParse(raw, System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out value);
        }
        if (System.Text.RegularExpressions.Regex.IsMatch(raw, @"^-?\d{1,3}(\.\d{3})+$"))
        {
            return int.TryParse(raw.Replace(".", ""), System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out value);
        }
        if (System.Text.RegularExpressions.Regex.IsMatch(raw, @"^-?\d{1,3}(,\d{3})+$"))
        {
            return int.TryParse(raw.Replace(",", ""), System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out value);
        }

        return false;
    }
}
