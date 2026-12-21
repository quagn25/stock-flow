using System.Security.Cryptography;
using System.Text;
using AutoMapper;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Coupons.DTOs;
using StockFlow.Application.Features.Coupons.Services;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Notifications.Services;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Events;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Application.Features.Payments.Services;
using StockFlow.Application.Features.Payments.Validators;
using StockFlow.Application.Features.Products.DTOs;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Application.Features.Products.Services;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Security;

public class Phase2ASecurityLogicTests
{
    [Fact]
    public void PaymentGatewayOptions_DefaultsAreEmpty_NotHardcodedSecrets()
    {
        var opts = new PaymentGatewayOptions();
        Assert.Equal(string.Empty, opts.VnPayHashSecret);
        Assert.Equal(string.Empty, opts.MoMoSecretKey);
    }

    [Fact]
    public async Task VnPayProvider_WhenSecretBlank_ReturnsInvalidSignature()
    {
        var provider = new VnPayPaymentProvider(Options.Create(new PaymentGatewayOptions { VnPayHashSecret = "" }));
        var rawData = "vnp_Amount=1000000&vnp_ResponseCode=00&vnp_TxnRef=1";
        using var hmac = new HMACSHA512(Encoding.UTF8.GetBytes(""));
        var sig = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(rawData))).ToLowerInvariant();

        var result = await provider.VerifyAndParseWebhookAsync(new PaymentWebhookPayload
        {
            QueryParams = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["vnp_Amount"] = "1000000",
                ["vnp_ResponseCode"] = "00",
                ["vnp_TxnRef"] = "1",
                ["vnp_SecureHash"] = sig
            }
        });

        Assert.False(result.IsValidSignature);
    }

    [Fact]
    public async Task MoMoProvider_WhenSecretBlank_ReturnsInvalidSignature()
    {
        var provider = new MoMoPaymentProvider(Options.Create(new PaymentGatewayOptions { MoMoSecretKey = "   " }));
        var rawHash = "amount=10000&orderId=1&resultCode=0&transId=TX1";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes("   "));
        var sig = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(rawHash))).ToLowerInvariant();
        var body = $"{{\"amount\":10000,\"orderId\":\"1\",\"resultCode\":0,\"transId\":\"TX1\",\"signature\":\"{sig}\"}}";

        var result = await provider.VerifyAndParseWebhookAsync(new PaymentWebhookPayload { Body = body });

        Assert.False(result.IsValidSignature);
    }

    [Fact]
    public async Task NotificationService_CreateAsync_WithSaveChangesFalse_DoesNotCommitEarly()
    {
        var repo = new Mock<StockFlow.Application.Features.Notifications.Repositories.INotificationRepository>();
        var uow = new Mock<IUnitOfWork>();
        var mapper = Mock.Of<IMapper>();
        var service = new NotificationService(repo.Object, uow.Object, mapper);

        await service.CreateAsync(
            Guid.NewGuid(),
            NotificationType.OrderConfirmed,
            "Title",
            "Message",
            "/orders/1",
            1,
            saveChanges: false);

        repo.Verify(r => r.AddAsync(It.IsAny<Notification>(), It.IsAny<CancellationToken>()), Times.Once);
        uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task OrderService_UpdateOrderStatusAsync_RunsInsideTransaction()
    {
        var orderRepo = new Mock<IOrderRepository>();
        var customerRepo = new Mock<ICustomerRepository>();
        var productRepo = new Mock<IProductRepository>();
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var uow = new Mock<IUnitOfWork>();
        var mediator = new Mock<IMediator>();
        var validator = new Mock<IValidator<CreateOrderRequest>>();
        var mapper = new Mock<IMapper>();

        var order = new Order("ORD-1", 1, "A", "0901", "Addr");
        orderRepo.Setup(r => r.GetByIdWithDetailsAsync(1)).ReturnsAsync(order);
        mapper.Setup(m => m.Map<OrderDto>(It.IsAny<Order>())).Returns(new OrderDto { Id = 1 });

        var txEntered = false;
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<StockFlow.Application.Common.Models.Result<OrderDto>>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<StockFlow.Application.Common.Models.Result<OrderDto>>>, CancellationToken>((fn, ct) =>
            {
                txEntered = true;
                return fn(ct);
            });

        var service = new OrderService(
            orderRepo.Object, customerRepo.Object, productRepo.Object, invRepo.Object,
            uow.Object, mapper.Object, mediator.Object, validator.Object);

        await service.UpdateOrderStatusAsync(1, OrderStatus.Confirmed, Guid.NewGuid());

        Assert.True(txEntered);
    }

    [Fact]
    public async Task PaymentService_ProcessWebhookAsync_RunsCaptureAndOrderConfirmInsideSingleTransaction()
    {
        var payRepo = new Mock<IPaymentRepository>();
        var uow = new Mock<IUnitOfWork>();
        var factory = new Mock<IPaymentProviderFactory>();
        var provider = new Mock<IPaymentGatewayProvider>();
        var mediator = new Mock<IMediator>();
        var mapper = new Mock<IMapper>();

        var payment = new Payment(10, PaymentMethod.VNPay, 100000m);
        payRepo.Setup(r => r.GetByOrderIdAsync(10)).ReturnsAsync(payment);
        provider.SetupGet(p => p.Method).Returns(PaymentMethod.VNPay);
        provider.SetupGet(p => p.ProviderName).Returns("VNPay");
        provider.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                Provider = "VNPay",
                OrderId = 10,
                Amount = 100000m,
                TransactionCode = "VNP-123"
            });
        factory.Setup(f => f.GetProvider("vnpay")).Returns(provider.Object);
        mapper.Setup(m => m.Map<StockFlow.Application.Features.Payments.DTOs.PaymentDto>(It.IsAny<Payment>()))
            .Returns(new StockFlow.Application.Features.Payments.DTOs.PaymentDto { Id = 1, Status = PaymentStatus.Paid });

        var txEntered = false;
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((fn, ct) =>
            {
                txEntered = true;
                return fn(ct);
            });

        var service = new PaymentService(
            payRepo.Object, uow.Object, mapper.Object, factory.Object,
            new VerifyBankTransferRequestValidator(),
            new MarkPaymentFailedRequestValidator(),
            new RefundPaymentRequestValidator(),
            new PaymentListQueryValidator(),
            Mock.Of<ILogger<PaymentService>>(),
            mediator.Object);

        await service.ProcessWebhookAsync("vnpay", new PaymentWebhookPayload());

        Assert.True(txEntered);
        mediator.Verify(m => m.Publish(It.IsAny<PaymentCompletedEvent>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData(-500.0, null, null)]
    [InlineData(0.0, null, null)]
    [InlineData(null, -100.0, null)]
    [InlineData(null, null, 0)]
    [InlineData(null, null, -5)]
    public void Coupon_Constructor_RejectsInvalidBounds(double? maxDiscount, double? minOrder, int? usageLimit)
    {
        Assert.Throws<ArgumentException>(() => new Coupon(
            "TEST10",
            DiscountType.Percentage,
            10,
            maxDiscountAmount: maxDiscount.HasValue ? (decimal)maxDiscount.Value : null,
            minOrderAmount: minOrder.HasValue ? (decimal)minOrder.Value : null,
            usageLimit: usageLimit));
    }

    [Fact]
    public async Task CouponService_CreateAndUpdate_ValidateBoundsAndNullCode()
    {
        var repo = new Mock<IRepository<Coupon, int>>();
        var uow = new Mock<IUnitOfWork>();
        var mapper = Mock.Of<IMapper>();
        var service = new CouponService(repo.Object, uow.Object, mapper);

        var createRes = await service.CreateCouponAsync(new CreateCouponRequest
        {
            Code = "NEGMAX",
            DiscountType = DiscountType.Percentage,
            DiscountValue = 10,
            MaxDiscountAmount = -5000
        });
        Assert.True(createRes.IsFailure);

        var existing = new Coupon("OLD", DiscountType.FixedAmount, 10000);
        repo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(existing);
        var updateRes = await service.UpdateCouponAsync(1, new UpdateCouponRequest
        {
            Code = null!,
            DiscountType = DiscountType.FixedAmount,
            DiscountValue = 10000
        });
        Assert.True(updateRes.IsFailure);
    }

    [Fact]
    public async Task OrderService_CreateOrderAsync_StoresNoteInShippingNotes()
    {
        var orderRepo = new Mock<IOrderRepository>();
        var customerRepo = new Mock<ICustomerRepository>();
        var productRepo = new Mock<IProductRepository>();
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var uow = new Mock<IUnitOfWork>();
        var mediator = new Mock<IMediator>();
        var validator = new Mock<IValidator<CreateOrderRequest>>();
        var mapper = new Mock<IMapper>();

        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "C1", "Test", "a@b.c", "0901");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        var addr = new CustomerAddress(1, "Recv", "0901", "123 St", "W", "D", "P", true);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(addr, 5);
        customer.CustomerAddresses.Add(addr);
        customerRepo.Setup(r => r.GetByUserIdWithAddressesAsync(userId)).ReturnsAsync(customer);

        var product = new Product("SKU-1", "Sua", 20000, 15000, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        productRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(product);

        var inv = new DomainInventory(1);
        inv.AddStock(10);
        invRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<DomainInventory, bool>>>(), default))
            .ReturnsAsync([inv]);
        orderRepo.Setup(r => r.GenerateOrderCodeAsync()).ReturnsAsync("ORD-20261221-0001");
        Order? savedOrder = null;
        orderRepo.Setup(r => r.AddAsync(It.IsAny<Order>(), default))
            .Callback<Order, CancellationToken>((o, _) => savedOrder = o)
            .Returns(Task.CompletedTask);
        orderRepo.Setup(r => r.GetByIdWithDetailsAsync(It.IsAny<long>()))
            .ReturnsAsync(() => savedOrder);
        validator.Setup(v => v.ValidateAsync(It.IsAny<CreateOrderRequest>(), default))
            .ReturnsAsync(new ValidationResult());
        mapper.Setup(m => m.Map<OrderDto>(It.IsAny<Order>()))
            .Returns((Order o) => new OrderDto { Id = o.Id, ShippingNotes = o.ShippingNotes });

        var service = new OrderService(
            orderRepo.Object, customerRepo.Object, productRepo.Object, invRepo.Object,
            uow.Object, mapper.Object, mediator.Object, validator.Object);

        var result = await service.CreateOrderAsync(userId, new CreateOrderRequest
        {
            CustomerAddressId = 5,
            PaymentMethod = PaymentMethod.COD,
            Note = "Giao giờ hành chính",
            Items = [new CreateOrderItemRequest { ProductId = 1, Quantity = 1 }]
        });

        Assert.True(result.IsSuccess);
        Assert.Equal("Giao giờ hành chính", savedOrder?.ShippingNotes);
    }

    [Fact]
    public async Task ProductService_GetProductsAsync_ExposesAvailableQuantityAndIsInStock()
    {
        var prodRepo = new Mock<IProductRepository>();
        var catRepo = new Mock<IRepository<Category, int>>();
        var uow = new Mock<IUnitOfWork>();

        var product = new Product("SKU-1", "Sua tuoi", 30000, 20000, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        var inv = new DomainInventory(1);
        inv.AddStock(10);
        inv.ReserveStock(3);
        typeof(Product).GetProperty("Inventory")?.SetValue(product, inv);

        prodRepo.Setup(r => r.GetProductsWithCategoryAsync(It.IsAny<ProductListQuery>(), default))
            .ReturnsAsync([product]);

        var service = new ProductService(prodRepo.Object, catRepo.Object, uow.Object);
        var result = await service.GetProductsAsync(new ProductListQuery());

        Assert.True(result.IsSuccess);
        var dto = result.Value.Single();
        Assert.Equal(7, dto.AvailableQuantity);
        Assert.True(dto.IsInStock);
    }
}
