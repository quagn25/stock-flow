using System.IO.Compression;
using AutoMapper;
using MediatR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Categories.Repositories;
using StockFlow.Application.Features.Excel.Services;
using StockFlow.Application.Features.Inventory;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Application.Features.Payments.Services;
using StockFlow.Application.Features.Payments.Validators;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using StockFlow.Infrastructure.Identity;
using Xunit;

namespace StockFlow.UnitTests.Security;

public class WaveBLogicTests
{
    [Fact]
    public void JwtTokenService_IncludesSecurityStampClaim_WhenProvided()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = "super-secret-key-for-unit-tests-at-least-32-chars",
                ["Jwt:Issuer"] = "StockFlow",
                ["Jwt:Audience"] = "StockFlowClient",
                ["Jwt:ExpiryInMinutes"] = "60"
            })
            .Build();

        var service = new JwtTokenService(config);
        var token = service.GenerateAccessToken(Guid.NewGuid(), "a@b.com", "Alice", ["Customer"], "STAMP-XYZ");
        var principal = service.ValidateToken(token);

        Assert.NotNull(principal);
        Assert.Equal("STAMP-XYZ", principal!.FindFirst("security_stamp")?.Value);
    }

    [Fact]
    public async Task ExcelService_ImportProducts_RejectsJavascriptImageUrl()
    {
        using var wb = new ClosedXML.Excel.XLWorkbook();
        var ws = wb.Worksheets.Add("Products");
        ws.Cell(1, 1).Value = "SKU";
        ws.Cell(1, 2).Value = "Name";
        ws.Cell(1, 3).Value = "Category";
        ws.Cell(1, 4).Value = "Cost";
        ws.Cell(1, 5).Value = "Price";
        ws.Cell(1, 11).Value = "ImageUrl";

        ws.Cell(2, 1).Value = "SP-XSS-1";
        ws.Cell(2, 2).Value = "Evil";
        ws.Cell(2, 3).Value = "Cat";
        ws.Cell(2, 4).Value = 1000;
        ws.Cell(2, 5).Value = 2000;
        ws.Cell(2, 11).Value = "javascript:alert(1)";

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        ms.Position = 0;

        var catRepo = new Mock<ICategoryRepository>();
        catRepo.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Category> { new("Cat") });

        var excelService = new ExcelService(
            Mock.Of<IProductRepository>(),
            catRepo.Object,
            Mock.Of<IInventoryRepository>(),
            Mock.Of<IRepository<InventoryBatch, long>>(),
            Mock.Of<IUnitOfWork>());

        var result = await excelService.ImportProductsFromExcelAsync(ms, Guid.NewGuid());

        Assert.Equal(0, result.CreatedCount);
        Assert.NotEmpty(result.Errors);
    }

    [Fact]
    public async Task ExcelService_ImportProducts_RejectsOverflowNumericCellWithoutThrowing()
    {
        using var wb = new ClosedXML.Excel.XLWorkbook();
        var ws = wb.Worksheets.Add("Products");
        ws.Cell(1, 1).Value = "SKU";
        ws.Cell(1, 2).Value = "Name";
        ws.Cell(1, 3).Value = "Category";
        ws.Cell(1, 4).Value = "Cost";
        ws.Cell(1, 5).Value = "Price";

        ws.Cell(2, 1).Value = "SP-BIG-1";
        ws.Cell(2, 2).Value = "Huge";
        ws.Cell(2, 3).Value = "Cat";
        ws.Cell(2, 4).Value = 1000;
        ws.Cell(2, 5).Value = 1e30;

        using var ms = new MemoryStream();
        wb.SaveAs(ms);
        ms.Position = 0;

        var catRepo = new Mock<ICategoryRepository>();
        catRepo.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Category> { new("Cat") });

        var excelService = new ExcelService(
            Mock.Of<IProductRepository>(),
            catRepo.Object,
            Mock.Of<IInventoryRepository>(),
            Mock.Of<IRepository<InventoryBatch, long>>(),
            Mock.Of<IUnitOfWork>());

        var result = await excelService.ImportProductsFromExcelAsync(ms, Guid.NewGuid());

        Assert.Equal(0, result.CreatedCount);
        Assert.NotEmpty(result.Errors);
    }

    [Fact]
    public async Task ExcelService_ImportProducts_RejectsOversizedUncompressedZip()
    {
        using var ms = new MemoryStream();
        using (var zip = new ZipArchive(ms, ZipArchiveMode.Create, leaveOpen: true))
        {
            var entry = zip.CreateEntry("xl/worksheets/sheet1.xml", CompressionLevel.SmallestSize);
            using var entryStream = entry.Open();
            var chunk = new byte[1024 * 1024]; // 1 MB zeros compresses tiny
            for (int i = 0; i < 55; i++)
            {
                entryStream.Write(chunk, 0, chunk.Length);
            }
        }
        ms.Position = 0;

        var excelService = new ExcelService(
            Mock.Of<IProductRepository>(),
            Mock.Of<ICategoryRepository>(),
            Mock.Of<IInventoryRepository>(),
            Mock.Of<IRepository<InventoryBatch, long>>(),
            Mock.Of<IUnitOfWork>());

        var result = await excelService.ImportProductsFromExcelAsync(ms, Guid.NewGuid());

        Assert.Equal(0, result.CreatedCount);
        Assert.NotEmpty(result.Errors);
    }

    [Fact]
    public async Task PaymentService_ProcessWebhook_KeepsPaymentPaidWhenFulfillmentThrows()
    {
        var payment = new Payment(orderId: 50, PaymentMethod.VNPay, amount: 100000);
        typeof(Payment).GetProperty("Id")!.SetValue(payment, 5L);

        var payRepo = new Mock<IPaymentRepository>();
        payRepo.Setup(r => r.GetByOrderIdAsync(50)).ReturnsAsync(payment);

        var provider = new Mock<IPaymentGatewayProvider>();
        provider.Setup(p => p.Method).Returns(PaymentMethod.VNPay);
        provider.Setup(p => p.ProviderName).Returns("VNPay");
        provider.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 50,
                Amount = 100000,
                TransactionCode = "VNP-555",
                PayloadHash = "hash"
            });

        var factory = new Mock<IPaymentProviderFactory>();
        factory.Setup(f => f.GetProvider("VNPay")).Returns(provider.Object);

        var saveCount = 0;
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task<bool>> op, CancellationToken ct) => op(ct));
        uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .Callback(() => saveCount++)
            .ReturnsAsync(1);

        var mediator = new Mock<IMediator>();
        mediator.Setup(m => m.Publish(It.IsAny<PaymentCompletedEvent>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new BusinessRuleException("Hết tồn kho khả dụng"));

        var mapper = new Mock<IMapper>();
        mapper.Setup(m => m.Map<StockFlow.Application.Features.Payments.DTOs.PaymentDto>(It.IsAny<Payment>()))
            .Returns((Payment p) => new StockFlow.Application.Features.Payments.DTOs.PaymentDto { Id = p.Id, Status = p.Status, Amount = p.Amount });

        var service = new PaymentService(
            payRepo.Object,
            uow.Object,
            mapper.Object,
            factory.Object,
            new VerifyBankTransferRequestValidator(),
            new MarkPaymentFailedRequestValidator(),
            new RefundPaymentRequestValidator(),
            new PaymentListQueryValidator(),
            Mock.Of<ILogger<PaymentService>>(),
            mediator.Object);

        var result = await service.ProcessWebhookAsync("VNPay", new PaymentWebhookPayload(), CancellationToken.None);

        Assert.True(result.IsSuccess);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
        Assert.True(saveCount >= 1);
    }
}
