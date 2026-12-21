using System.Text.Json;
using ClosedXML.Excel;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.API.Middleware;
using StockFlow.Application.Abstractions.Common;
using StockFlow.Application.Abstractions.Identity;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Auth.DTOs;
using StockFlow.Application.Features.Auth.Services;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Excel.DTOs;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Inventory.Services;
using StockFlow.Application.Features.Orders.Events;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Security;

public class Phase3SecurityLogicTests
{
    [Fact]
    public async Task ExceptionHandlingMiddleware_On500_DoesNotLeakRawExceptionMessage()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        RequestDelegate next = _ => throw new InvalidOperationException("SECRET_MYSQL_CONNECTION_PASSWORD");
        var middleware = new ExceptionHandlingMiddleware(next, Mock.Of<ILogger<ExceptionHandlingMiddleware>>());

        await middleware.InvokeAsync(context);

        Assert.Equal(StatusCodes.Status500InternalServerError, context.Response.StatusCode);
        context.Response.Body.Position = 0;
        var body = await new StreamReader(context.Response.Body).ReadToEndAsync();
        Assert.DoesNotContain("SECRET_MYSQL_CONNECTION_PASSWORD", body);
        using var doc = JsonDocument.Parse(body);
        Assert.True(doc.RootElement.TryGetProperty("traceId", out _));
    }

    [Fact]
    public async Task AuthService_GoogleLoginAsync_ExpiresAtMatchesAccessTokenNotRefreshToken()
    {
        var identity = new Mock<IIdentityService>();
        var jwt = new Mock<IJwtTokenService>();
        var refresh = new Mock<IRefreshTokenService>();
        var google = new Mock<IGoogleAuthService>();
        var userId = Guid.NewGuid();
        var userDto = new IdentityUserDto(userId, "u@test.com", "User", true, false, ["Customer"]);

        google.Setup(g => g.VerifyTokenAsync("idtok", default))
            .ReturnsAsync(new GoogleUserInfo("u@test.com", "User", null, "sub-1"));
        identity.Setup(i => i.GetOrCreateExternalUserAsync("Google", "sub-1", "u@test.com", "User"))
            .ReturnsAsync((userDto, false));
        jwt.Setup(j => j.GenerateAccessToken(userId, "u@test.com", "User", It.IsAny<IList<string>>()))
            .Returns("acc-tok");
        jwt.Setup(j => j.GenerateRefreshToken()).Returns("ref-tok");

        var service = new AuthService(identity.Object, jwt.Object, refresh.Object, Mock.Of<IEmailService>(), null, google.Object);
        var before = DateTime.UtcNow;
        var res = await service.GoogleLoginAsync(new GoogleLoginRequest("idtok", RememberMe: true));

        Assert.True(res.IsSuccess);
        Assert.True(res.Value.ExpiresAt <= before.AddHours(2));
    }

    [Fact]
    public void ExportProductsToExcel_NeutralizesFormulaInjectionPrefixes()
    {
        var service = new ExcelService(
            Mock.Of<IProductRepository>(),
            Mock.Of<ICategoryRepository>(),
            Mock.Of<IInventoryRepository>(),
            Mock.Of<IRepository<InventoryBatch, long>>(),
            Mock.Of<IUnitOfWork>());

        var bytes = service.ExportProductsToExcel([
            new ProductExportDto(1, "=SUM(A1:A2)", "+CMD|' /C calc'!A0", "@Cat", 1000, 2000, "Hop", "-123", 5, true)
        ]);

        using var ms = new MemoryStream(bytes);
        using var wb = new XLWorkbook(ms);
        var ws = wb.Worksheet(1);
        Assert.False(ws.Cell(5, 2).HasFormula);
        Assert.Equal(XLDataType.Text, ws.Cell(5, 2).DataType);
        Assert.True(ws.Cell(5, 2).Style.IncludeQuotePrefix || ws.Cell(5, 2).GetString().StartsWith("'"));
        Assert.False(ws.Cell(5, 3).HasFormula);
        Assert.True(ws.Cell(5, 3).Style.IncludeQuotePrefix || ws.Cell(5, 3).GetString().StartsWith("'"));
        Assert.False(ws.Cell(5, 4).HasFormula);
        Assert.True(ws.Cell(5, 4).Style.IncludeQuotePrefix || ws.Cell(5, 4).GetString().StartsWith("'"));
        Assert.False(ws.Cell(5, 8).HasFormula);
        Assert.True(ws.Cell(5, 8).Style.IncludeQuotePrefix || ws.Cell(5, 8).GetString().StartsWith("'"));
    }

    [Fact]
    public async Task ImportProductsFromExcel_ParsesVietnameseThousands_AndRejectsInvalidStockOrNegativeCost()
    {
        var cat = new Category("Sữa", "desc");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(cat, 1);

        var prodRepo = new Mock<IProductRepository>();
        var catRepo = new Mock<ICategoryRepository>();
        var invRepo = new Mock<IInventoryRepository>();
        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();
        var uow = new Mock<IUnitOfWork>();

        catRepo.Setup(r => r.GetAllAsync(default)).ReturnsAsync([cat]);
        Product? createdProduct = null;
        prodRepo.Setup(r => r.AddAsync(It.IsAny<Product>(), default))
            .Callback<Product, CancellationToken>((p, _) =>
            {
                typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(p, 100);
                createdProduct = p;
            })
            .Returns(Task.CompletedTask);

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Sheet1");
        ws.Cell(1, 1).Value = "SKU";
        ws.Cell(1, 2).Value = "Name";
        // Row 2: valid Vietnamese thousands string "25.000" and "35.000"
        ws.Cell(2, 1).Value = "VN-001";
        ws.Cell(2, 2).Value = "Sữa tươi VN";
        ws.Cell(2, 3).Value = "Sữa";
        ws.Cell(2, 4).Value = "25.000";
        ws.Cell(2, 5).Value = "35.000";
        ws.Cell(2, 8).Value = "10";
        // Row 3: invalid fractional stock "10.5"
        ws.Cell(3, 1).Value = "BAD-STK";
        ws.Cell(3, 2).Value = "Bad Stock";
        ws.Cell(3, 3).Value = "Sữa";
        ws.Cell(3, 4).Value = "10000";
        ws.Cell(3, 5).Value = "20000";
        ws.Cell(3, 8).Value = "10.5";
        // Row 4: negative cost "-5000"
        ws.Cell(4, 1).Value = "BAD-COST";
        ws.Cell(4, 2).Value = "Bad Cost";
        ws.Cell(4, 3).Value = "Sữa";
        ws.Cell(4, 4).Value = "-5000";
        ws.Cell(4, 5).Value = "20000";
        ws.Cell(4, 8).Value = "5";

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        ms.Position = 0;

        var service = new ExcelService(prodRepo.Object, catRepo.Object, invRepo.Object, batchRepo.Object, uow.Object);
        var result = await service.ImportProductsFromExcelAsync(ms, Guid.NewGuid());

        Assert.NotNull(createdProduct);
        Assert.Equal(25000m, createdProduct!.CostPrice);
        Assert.Equal(35000m, createdProduct.SellingPrice);
        Assert.Equal(1, result.CreatedCount);
        Assert.Equal(2, result.Errors.Count);
    }

    [Fact]
    public async Task InventoryBatchService_GetExpiringBatches_RejectsOverflowDays()
    {
        var service = new InventoryBatchService(Mock.Of<IRepository<InventoryBatch, long>>(), Mock.Of<IUnitOfWork>());
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() => service.GetExpiringBatchesAsync(int.MaxValue));
    }

    [Fact]
    public async Task OrderConfirmedEventHandler_DeductsBatchesUsingFefo_SkippingExpired()
    {
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var txRepo = new Mock<IRepository<InventoryTransaction, long>>();
        var batchRepo = new Mock<IRepository<InventoryBatch, long>>();

        var inv = new DomainInventory(1);
        inv.AddStock(15);
        invRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync([inv]);

        var expiredBatch = new InventoryBatch(1, "LOT-EXP", 5, 10000, null, DateTime.UtcNow.AddDays(-2));
        var soonBatch = new InventoryBatch(1, "LOT-SOON", 4, 10000, null, DateTime.UtcNow.AddDays(5));
        var laterBatch = new InventoryBatch(1, "LOT-LATER", 6, 10000, null, DateTime.UtcNow.AddDays(30));
        batchRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<InventoryBatch, bool>>>(), default))
            .ReturnsAsync([expiredBatch, laterBatch, soonBatch]);

        var order = new Order("ORD-FEFO", 1, "A", "0901", "Addr");
        order.AddItem(1, 6, 20000, 10000);

        var handler = new StockFlow.Application.Features.Orders.EventHandlers.OrderConfirmedEventHandler(
            invRepo.Object, txRepo.Object, null, batchRepo.Object);

        await handler.Handle(new OrderConfirmedEvent(order, Guid.NewGuid()), default);

        Assert.Equal(5, expiredBatch.Quantity); // expired untouched
        Assert.Equal(0, soonBatch.Quantity);    // 4 taken from earliest active
        Assert.Equal(4, laterBatch.Quantity);   // remaining 2 taken from later batch
        Assert.Equal(9, inv.Quantity);
    }
}
