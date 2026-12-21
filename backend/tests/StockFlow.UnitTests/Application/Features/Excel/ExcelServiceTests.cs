using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.Excel;

public class ExcelServiceTests
{
    private readonly Mock<IProductRepository> _productRepoMock;
    private readonly Mock<ICategoryRepository> _categoryRepoMock;
    private readonly Mock<IInventoryRepository> _inventoryRepoMock;
    private readonly Mock<IRepository<InventoryBatch, long>> _batchRepoMock;
    private readonly Mock<IUnitOfWork> _unitOfWorkMock;
    private readonly ExcelService _service;

    public ExcelServiceTests()
    {
        _productRepoMock = new Mock<IProductRepository>();
        _categoryRepoMock = new Mock<ICategoryRepository>();
        _inventoryRepoMock = new Mock<IInventoryRepository>();
        _batchRepoMock = new Mock<IRepository<InventoryBatch, long>>();
        _unitOfWorkMock = new Mock<IUnitOfWork>();

        _service = new ExcelService(
            _productRepoMock.Object,
            _categoryRepoMock.Object,
            _inventoryRepoMock.Object,
            _batchRepoMock.Object,
            _unitOfWorkMock.Object);
    }

    [Fact]
    public void ExportProductsToExcel_GeneratesNonEmptyByteArray()
    {
        var products = new List<ProductExportDto>
        {
            new ProductExportDto(1, "SKU-01", "Dâu Tây Đà Lạt", "Trái Cây", 50000, 75000, "Hộp", "89380001", 20, true)
        };

        var bytes = _service.ExportProductsToExcel(products);

        Assert.NotNull(bytes);
        Assert.True(bytes.Length > 0);
    }

    [Fact]
    public void ExportInventoryToExcel_GeneratesNonEmptyByteArray()
    {
        var inventories = new List<InventoryExportDto>
        {
            new InventoryExportDto(1, "SKU-01", "Dâu Tây Đà Lạt", "Trái Cây", 20, 5, "Bình thường")
        };

        var bytes = _service.ExportInventoryToExcel(inventories);

        Assert.NotNull(bytes);
        Assert.True(bytes.Length > 0);
    }

    [Fact]
    public void GenerateProductImportTemplate_GeneratesValidTemplate()
    {
        var bytes = _service.GenerateProductImportTemplate();

        Assert.NotNull(bytes);
        Assert.True(bytes.Length > 0);
    }

    [Fact]
    public async Task ImportProductsFromExcelAsync_EmptyStream_HandlesGracefully()
    {
        var templateBytes = _service.GenerateProductImportTemplate();
        using var stream = new MemoryStream(templateBytes);

        var category1 = new Category("Rau Củ Tươi", "Mô tả");
        typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(category1, 1);

        var category2 = new Category("Trái Cây Tươi", "Mô tả");
        typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(category2, 2);

        var categories = new List<Category> { category1, category2 };
        _categoryRepoMock.Setup(c => c.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(categories);

        int generatedId = 100;
        _productRepoMock.Setup(p => p.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()))
            .Callback<Product, CancellationToken>((prod, ct) => {
                typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(prod, generatedId++);
            });

        var importerUserId = System.Guid.NewGuid();
        var capturedTransactions = new List<InventoryTransaction>();
        var capturedBatches = new List<InventoryBatch>();

        _inventoryRepoMock.Setup(i => i.AddTransactionAsync(It.IsAny<InventoryTransaction>(), It.IsAny<CancellationToken>()))
            .Callback<InventoryTransaction, CancellationToken>((tx, ct) => capturedTransactions.Add(tx))
            .Returns(Task.CompletedTask);
        _batchRepoMock.Setup(b => b.AddAsync(It.IsAny<InventoryBatch>(), It.IsAny<CancellationToken>()))
            .Callback<InventoryBatch, CancellationToken>((batch, ct) => capturedBatches.Add(batch))
            .Returns(Task.CompletedTask);

        var result = await _service.ImportProductsFromExcelAsync(stream, importerUserId);

        Assert.NotNull(result);
        Assert.Equal(2, result.TotalRows); // 2 sample rows in template
        Assert.Equal(2, result.CreatedCount);
        Assert.Equal(2, capturedBatches.Count);
        Assert.All(capturedTransactions, tx => Assert.Equal(importerUserId, tx.CreatedByUserId));
    }

    [Fact]
    public async Task ImportProductsFromExcelAsync_ParsesDecimalStringPriceAccurately()
    {
        using var wb = new ClosedXML.Excel.XLWorkbook();
        var ws = wb.Worksheets.Add("Sheet1");
        ws.Cell(1, 1).Value = "SKU";
        ws.Cell(2, 1).Value = "DEC-TEST-01";
        ws.Cell(2, 2).Value = "Sữa Test Decimal";
        ws.Cell(2, 3).Value = "Sữa";
        ws.Cell(2, 4).Value = "20500.00";
        ws.Cell(2, 5).Value = "28500.00";
        ws.Cell(2, 6).Value = "Hộp";
        ws.Cell(2, 8).Value = 10;
        ws.Cell(2, 9).Value = 5;

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        ms.Position = 0;

        var cat = new Category("Sữa", "Danh mục test");
        typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(cat, 1);
        _categoryRepoMock.Setup(c => c.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Category> { cat });

        Product? created = null;
        _productRepoMock.Setup(p => p.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()))
            .Callback<Product, CancellationToken>((prod, ct) => {
                typeof(BaseEntity<int>).GetProperty(nameof(BaseEntity<int>.Id))!.SetValue(prod, 99);
                created = prod;
            });

        var result = await _service.ImportProductsFromExcelAsync(ms, System.Guid.NewGuid());

        Assert.Equal(1, result.CreatedCount);
        Assert.NotNull(created);
        Assert.Equal(20500m, created!.CostPrice);
        Assert.Equal(28500m, created.SellingPrice);
    }

    [Fact]
    public void ExportXntReportToExcel_GeneratesNonEmptyByteArray()
    {
        var report = new StockFlow.Application.Features.Reports.DTOs.XntSummaryReportDto
        {
            FromDate = System.DateTime.UtcNow.AddDays(-30),
            ToDate = System.DateTime.UtcNow,
            TotalProducts = 1,
            TotalBeginningQuantity = 50,
            TotalBeginningValue = 500000m,
            TotalInflowQuantity = 100,
            TotalInflowValue = 1000000m,
            TotalOutflowQuantity = 80,
            TotalOutflowValue = 800000m,
            TotalOutflowRevenue = 1200000m,
            TotalEndingQuantity = 70,
            TotalEndingValue = 700000m,
            TotalGrossProfit = 400000m,
            AverageProfitMargin = 33.3,
            Items = new List<StockFlow.Application.Features.Reports.DTOs.XntReportItemDto>
            {
                new()
                {
                    ProductId = 1,
                    ProductCode = "SKU-01",
                    ProductName = "Cải Bó Xôi Hữu Cơ",
                    CategoryName = "Rau Củ Tươi",
                    Unit = "Kg",
                    CostPrice = 10000m,
                    SellingPrice = 15000m,
                    BeginningQuantity = 50,
                    BeginningValue = 500000m,
                    InflowQuantity = 100,
                    InflowValue = 1000000m,
                    OutflowQuantity = 80,
                    OutflowValue = 800000m,
                    OutflowRevenue = 1200000m,
                    EndingQuantity = 70,
                    EndingValue = 700000m,
                    GrossProfit = 400000m,
                    GrossProfitMargin = 33.3
                }
            }
        };

        var bytes = _service.ExportXntReportToExcel(report);

        Assert.NotNull(bytes);
        Assert.True(bytes.Length > 0);
    }
}
