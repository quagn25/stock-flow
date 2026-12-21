using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // Yêu cầu đăng nhập mặc định
public class ProductsController(
    IProductService productService,
    IExcelService excelService,
    IProductReviewService reviewService,
    IInventoryRepository inventoryRepository) : ControllerBase
{
    private Guid GetUserId()
    {
        var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
        {
            throw new UnauthorizedAccessException("User ID is missing or invalid in token.");
        }
        return userId;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetProducts([FromQuery] ProductListQuery query, CancellationToken cancellationToken)
    {
        var result = await productService.GetProductsAsync(query, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);

        var isAdmin = User.IsInRole("Admin");
        var data = isAdmin ? result.Value : result.Value.Select(p => p with { CostPrice = 0m });
        return Ok(data);
    }

    [HttpGet("export-excel")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ExportProductsExcel([FromQuery] ProductListQuery query, CancellationToken cancellationToken)
    {
        var exportQuery = new ProductListQuery
        {
            CategoryId = query.CategoryId,
            IsActive = query.IsActive,
            SearchTerm = query.SearchTerm,
            PageNumber = 1,
            PageSize = 10000
        };

        var result = await productService.GetProductsAsync(exportQuery, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);

        var invList = await inventoryRepository.GetListAsync(
            new StockFlow.Application.Features.Inventory.DTOs.InventoryListQuery { PageIndex = 1, PageSize = 10000 },
            cancellationToken);
        var stockByProduct = invList.Items.ToDictionary(i => i.ProductId, i => i.Quantity);

        var exportDtos = result.Value.Select(p => new ProductExportDto(
            p.Id,
            p.SKU,
            p.Name,
            p.CategoryName,
            p.CostPrice,
            p.SellingPrice,
            p.Unit ?? "Kg",
            p.Barcode ?? "-",
            stockByProduct.GetValueOrDefault(p.Id, 0),
            p.IsActive
        )).ToList();

        var bytes = excelService.ExportProductsToExcel(exportDtos);
        var fileName = $"StockFlow_SanPham_{DateTime.Now:yyyyMMdd_HHmmss}.xlsx";
        return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName);
    }

    [HttpGet("import-template")]
    [Authorize(Roles = "Admin")]
    public IActionResult DownloadImportTemplate()
    {
        var bytes = excelService.GenerateProductImportTemplate();
        return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Mau_Nhap_SanPham_StockFlow.xlsx");
    }

    [HttpPost("import-excel")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ImportProductsExcel(IFormFile file, CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { Message = "Vui lòng chọn file Excel hợp lệ (.xlsx)" });
        }

        if (file.Length > 10 * 1024 * 1024)
        {
            return BadRequest(new { Message = "Dung lượng file vượt quá giới hạn tối đa 10 MB." });
        }

        if (!file.FileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { Message = "Định dạng file không được hỗ trợ. Vui lòng sử dụng file .xlsx" });
        }

        var userId = GetUserId();
        using var stream = file.OpenReadStream();
        var magic = new byte[4];
        var read = await stream.ReadAsync(magic.AsMemory(0, 4), cancellationToken);
        if (read < 4 || magic[0] != 0x50 || magic[1] != 0x4B || magic[2] != 0x03 || magic[3] != 0x04)
        {
            return BadRequest(new { Message = "Nội dung file không đúng định dạng .xlsx hợp lệ." });
        }
        stream.Position = 0;
        var result = await excelService.ImportProductsFromExcelAsync(stream, userId, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id}/reviews")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductReviews(int id, CancellationToken cancellationToken)
    {
        var result = await reviewService.GetProductReviewsAsync(id, cancellationToken);
        if (!result.IsSuccess) return NotFound(result.Error);
        return Ok(result.Value);
    }

    [HttpPost("{id}/reviews")]
    [Authorize]
    public async Task<IActionResult> CreateProductReview(int id, [FromBody] CreateProductReviewRequest request, CancellationToken cancellationToken)
    {
        var userId = GetUserId();
        var result = await reviewService.CreateReviewAsync(id, userId, request, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);
        return Ok(result.Value);
    }

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductById(int id, CancellationToken cancellationToken)
    {
        var result = await productService.GetProductByIdAsync(id, cancellationToken);
        if (!result.IsSuccess)
        {
            return NotFound(result.Error);
        }

        var isAdmin = User.IsInRole("Admin");
        var data = isAdmin ? result.Value : result.Value with { CostPrice = 0m };
        return Ok(data);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateProduct([FromBody] CreateProductRequest request, CancellationToken cancellationToken)
    {
        var result = await productService.CreateProductAsync(request, cancellationToken);
        
        if (result.IsSuccess)
        {
            return CreatedAtAction(nameof(GetProductById), new { id = result.Value.Id }, result.Value);
        }

        return BadRequest(result.Error);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateProduct(int id, [FromBody] UpdateProductRequest request, CancellationToken cancellationToken)
    {
        var result = await productService.UpdateProductAsync(id, request, cancellationToken);
        if (!result.IsSuccess)
        {
            if (result.Error.Code == "Product.NotFound") return NotFound(result.Error);
            return BadRequest(result.Error);
        }
        return NoContent();
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ToggleStatus(int id, CancellationToken cancellationToken)
    {
        var result = await productService.ToggleStatusAsync(id, cancellationToken);
        if (!result.IsSuccess)
        {
            if (result.Error.Code == "Product.NotFound") return NotFound(result.Error);
            return BadRequest(result.Error);
        }
        return NoContent();
    }
}
