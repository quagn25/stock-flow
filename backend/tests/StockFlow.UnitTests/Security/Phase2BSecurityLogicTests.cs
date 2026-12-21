using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using AutoMapper;
using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Repositories;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Features.Orders.Validators;
using StockFlow.Application.Features.Payments.DTOs;
using StockFlow.Application.Features.Payments.Providers;
using StockFlow.Application.Features.Payments.Repositories;
using StockFlow.Application.Features.Payments.Services;
using StockFlow.Application.Features.Payments.Validators;
using StockFlow.Application.Features.Pos.DTOs;
using StockFlow.Application.Features.Pos.Services;
using StockFlow.Application.Features.Products.Repositories;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Persistence;
using StockFlow.Infrastructure.Persistence.Repositories;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.UnitTests.Security;

public class Phase2BSecurityLogicTests
{
    private static PaymentService CreatePaymentService(
        Mock<IPaymentRepository> payRepo,
        Mock<IPaymentGatewayProvider> provider)
    {
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((fn, ct) => fn(ct));
        var factory = new Mock<IPaymentProviderFactory>();
        factory.Setup(f => f.GetProvider(It.IsAny<string>())).Returns(provider.Object);
        var mapper = new Mock<IMapper>();
        mapper.Setup(m => m.Map<StockFlow.Application.Features.Payments.DTOs.PaymentDto>(It.IsAny<Payment>()))
            .Returns((Payment p) => new StockFlow.Application.Features.Payments.DTOs.PaymentDto { Id = p.Id, Status = p.Status, Amount = p.Amount });

        return new PaymentService(
            payRepo.Object,
            uow.Object,
            mapper.Object,
            factory.Object,
            new VerifyBankTransferRequestValidator(),
            new MarkPaymentFailedRequestValidator(),
            new RefundPaymentRequestValidator(),
            new PaymentListQueryValidator(),
            Mock.Of<ILogger<PaymentService>>(),
            Mock.Of<IMediator>());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-50000)]
    public async Task ProcessWebhook_WhenAmountIsZeroOrNegative_ReturnsAmountMismatch(decimal badAmount)
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        var payRepo = new Mock<IPaymentRepository>();
        payRepo.Setup(r => r.GetByOrderIdAsync(1)).ReturnsAsync(payment);

        var provider = new Mock<IPaymentGatewayProvider>();
        provider.SetupGet(p => p.Method).Returns(PaymentMethod.VNPay);
        provider.SetupGet(p => p.ProviderName).Returns("VNPay");
        provider.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 1,
                Amount = badAmount,
                TransactionCode = "TX-BAD"
            });

        var service = CreatePaymentService(payRepo, provider);
        var result = await service.ProcessWebhookAsync("vnpay", new PaymentWebhookPayload());

        Assert.True(result.IsFailure);
        Assert.Equal("Validation.Payment.AmountMismatch", result.Error.Code);
        Assert.Equal(PaymentStatus.Pending, payment.Status);
    }

    [Fact]
    public async Task ProcessWebhook_WhenAlreadyPaidAndWebhookFailed_ReturnsValidationNot500()
    {
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        payment.MarkAsPaid("VNP-1");
        var payRepo = new Mock<IPaymentRepository>();
        payRepo.Setup(r => r.GetByOrderIdAsync(1)).ReturnsAsync(payment);

        var provider = new Mock<IPaymentGatewayProvider>();
        provider.SetupGet(p => p.Method).Returns(PaymentMethod.VNPay);
        provider.SetupGet(p => p.ProviderName).Returns("VNPay");
        provider.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = false,
                OrderId = 1,
                Amount = 100000m,
                TransactionCode = "VNP-FAIL"
            });

        var service = CreatePaymentService(payRepo, provider);
        var result = await service.ProcessWebhookAsync("vnpay", new PaymentWebhookPayload());

        Assert.True(result.IsFailure);
        Assert.Equal(PaymentStatus.Paid, payment.Status);
    }

    [Fact]
    public async Task ProcessWebhook_WhenOrderCancelled_DoesNotMarkPaid()
    {
        var order = new Order("ORD-1", 1, "A", "0901", "Addr");
        order.Cancel();
        var payment = new Payment(1, PaymentMethod.VNPay, 100000m);
        typeof(Payment).GetProperty("Order")?.SetValue(payment, order);

        var payRepo = new Mock<IPaymentRepository>();
        payRepo.Setup(r => r.GetByOrderIdAsync(1)).ReturnsAsync(payment);

        var provider = new Mock<IPaymentGatewayProvider>();
        provider.SetupGet(p => p.Method).Returns(PaymentMethod.VNPay);
        provider.SetupGet(p => p.ProviderName).Returns("VNPay");
        provider.Setup(p => p.VerifyAndParseWebhookAsync(It.IsAny<PaymentWebhookPayload>(), default))
            .ReturnsAsync(new PaymentWebhookResult
            {
                IsValidSignature = true,
                IsSuccess = true,
                OrderId = 1,
                Amount = 100000m,
                TransactionCode = "VNP-1"
            });

        var service = CreatePaymentService(payRepo, provider);
        var result = await service.ProcessWebhookAsync("vnpay", new PaymentWebhookPayload());

        Assert.True(result.IsFailure);
        Assert.Equal(PaymentStatus.Pending, payment.Status);
    }

    [Fact]
    public async Task MoMoProvider_WhenJsonAmountIsWrongType_ReturnsInvalidInsteadOfThrowing()
    {
        var provider = new MoMoPaymentProvider(Options.Create(new PaymentGatewayOptions { MoMoSecretKey = "secret-key-123" }));
        var result = await provider.VerifyAndParseWebhookAsync(new PaymentWebhookPayload
        {
            Body = """{"amount":"not-a-number","orderId":"1","resultCode":0,"transId":"TX1","signature":"abc"}"""
        });

        Assert.False(result.IsValidSignature);
    }

    [Fact]
    public void Order_CancelTwice_ThrowsInvalidOperationException()
    {
        var order = new Order("ORD-1", 1, "A", "0901", "Addr");
        order.Cancel();
        Assert.Throws<InvalidOperationException>(() => order.Cancel());
    }

    [Fact]
    public void Order_UpdateShippingDetails_WhenCancelledOrCompleted_Throws()
    {
        var cancelled = new Order("ORD-1", 1, "A", "0901", "Addr");
        cancelled.Cancel();
        Assert.Throws<InvalidOperationException>(() => cancelled.UpdateShippingDetails("GHN", "TRACK1"));
    }

    [Fact]
    public void CreateOrderRequestValidator_RejectsCashForOnlineOrder()
    {
        var validator = new CreateOrderRequestValidator();
        var result = validator.Validate(new CreateOrderRequest
        {
            CustomerAddressId = 1,
            PaymentMethod = PaymentMethod.Cash,
            Items = [new CreateOrderItemRequest { ProductId = 1, Quantity = 1 }]
        });
        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task OrdersController_CancelMyOrder_WhenNotFound_Returns404()
    {
        var mockService = new Mock<IOrderService>();
        mockService.Setup(s => s.CancelMyOrderAsync(It.IsAny<Guid>(), 999))
            .ReturnsAsync(Error.NotFound("Order.NotFound", "Không tìm thấy đơn hàng."));

        var controller = new OrdersController(mockService.Object)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString())], "mock"))
                }
            }
        };

        var result = await controller.CancelMyOrder(999);
        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task OrderService_CreateOrder_With100PercentCoupon_DoesNotThrow500()
    {
        var orderRepo = new Mock<IOrderRepository>();
        var customerRepo = new Mock<ICustomerRepository>();
        var productRepo = new Mock<IProductRepository>();
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var couponRepo = new Mock<IRepository<Coupon, int>>();
        var uow = new Mock<IUnitOfWork>();
        var mediator = new Mock<IMediator>();
        var validator = new Mock<IValidator<CreateOrderRequest>>();
        var mapper = new Mock<IMapper>();

        var userId = Guid.NewGuid();
        var customer = new Customer(userId, "C1", "Test", "a@b.c", "0901");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);
        var addr = new CustomerAddress(1, "Recv", "0901", "123", "W", "D", "P", true);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(addr, 5);
        customer.CustomerAddresses.Add(addr);
        customerRepo.Setup(r => r.GetByUserIdWithAddressesAsync(userId)).ReturnsAsync(customer);

        var product = new Product("SKU-1", "Sua", 20000, 10000, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        productRepo.Setup(r => r.GetByIdAsync(1, default)).ReturnsAsync(product);
        var inv = new DomainInventory(1);
        inv.AddStock(5);
        invRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<DomainInventory, bool>>>(), default)).ReturnsAsync([inv]);

        var coupon = new Coupon("FREE100", DiscountType.Percentage, 100);
        couponRepo.Setup(r => r.FirstOrDefaultAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Coupon, bool>>>(), default)).ReturnsAsync(coupon);

        orderRepo.Setup(r => r.GenerateOrderCodeAsync()).ReturnsAsync("ORD-20261221-0001");
        Order? saved = null;
        orderRepo.Setup(r => r.AddAsync(It.IsAny<Order>(), default))
            .Callback<Order, CancellationToken>((o, _) => saved = o)
            .Returns(Task.CompletedTask);
        orderRepo.Setup(r => r.GetByIdWithDetailsAsync(It.IsAny<long>())).ReturnsAsync(() => saved);
        validator.Setup(v => v.ValidateAsync(It.IsAny<CreateOrderRequest>(), default)).ReturnsAsync(new ValidationResult());
        mapper.Setup(m => m.Map<OrderDto>(It.IsAny<Order>())).Returns((Order o) => new OrderDto { TotalAmount = o.TotalAmount });

        var service = new OrderService(
            orderRepo.Object, customerRepo.Object, productRepo.Object, invRepo.Object,
            uow.Object, mapper.Object, mediator.Object, validator.Object, couponRepo.Object);

        var result = await service.CreateOrderAsync(userId, new CreateOrderRequest
        {
            CustomerAddressId = 5,
            PaymentMethod = PaymentMethod.COD,
            CouponCode = "FREE100",
            Items = [new CreateOrderItemRequest { ProductId = 1, Quantity = 1 }]
        });

        Assert.True(result.IsSuccess);
        Assert.Equal(0m, result.Value.TotalAmount);
    }

    [Fact]
    public async Task PosController_Returns403ForDiscountNotAllowed_And409ForConcurrency()
    {
        var posMock = new Mock<IPosService>();
        posMock.Setup(s => s.CheckoutAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<PosCheckoutRequest>(), false))
            .ReturnsAsync(Error.Forbidden("Pos.DiscountNotAllowed", "Forbidden"));
        var controller = new PosController(posMock.Object)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity([
                        new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()),
                        new Claim(ClaimTypes.Role, "Staff")
                    ], "mock"))
                }
            }
        };

        var res403 = await controller.Checkout(new PosCheckoutRequest { DiscountAmount = 1000 });
        var obj403 = Assert.IsType<ObjectResult>(res403);
        Assert.Equal(StatusCodes.Status403Forbidden, obj403.StatusCode);

        posMock.Setup(s => s.CheckoutAsync(It.IsAny<Guid>(), It.IsAny<string>(), It.IsAny<PosCheckoutRequest>(), false))
            .ReturnsAsync(Error.Conflict("Inventory.ConcurrencyConflict", "Conflict"));
        var res409 = await controller.Checkout(new PosCheckoutRequest());
        var obj409 = Assert.IsType<ConflictObjectResult>(res409);
        Assert.Equal(StatusCodes.Status409Conflict, obj409.StatusCode);
    }

    [Fact]
    public async Task PosService_RejectsNonCashUnderpay_AndOnlinePaymentMethods()
    {
        var orderRepo = new Mock<IOrderRepository>();
        var customerRepo = new Mock<ICustomerRepository>();
        var prodRepo = new Mock<IRepository<Product, int>>();
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var uow = new Mock<IUnitOfWork>();
        var mediator = new Mock<IMediator>();

        var product = new Product("SKU-1", "Sua", 50000, 30000, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        var inv = new DomainInventory(1);
        inv.AddStock(10);
        var customer = new Customer(Guid.NewGuid(), "KH-RETAIL", "Khach le", "r@local", "0900");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);

        prodRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Product, bool>>>(), default)).ReturnsAsync([product]);
        invRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<DomainInventory, bool>>>(), default)).ReturnsAsync([inv]);
        customerRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Customer, bool>>>(), default)).ReturnsAsync([customer]);
        orderRepo.Setup(r => r.GenerateOrderCodeAsync()).ReturnsAsync("ORD-1");

        var service = new PosService(orderRepo.Object, customerRepo.Object, prodRepo.Object, invRepo.Object, uow.Object, mediator.Object);

        var underpay = await service.CheckoutAsync(Guid.NewGuid(), "Admin", new PosCheckoutRequest
        {
            PaymentMethod = PaymentMethod.BankTransfer,
            CustomerPaidAmount = 1000,
            Items = [new PosCheckoutItemRequest { ProductId = 1, Quantity = 1 }]
        }, allowManualDiscount: true);
        Assert.True(underpay.IsFailure);

        var invalidMethod = await service.CheckoutAsync(Guid.NewGuid(), "Admin", new PosCheckoutRequest
        {
            PaymentMethod = PaymentMethod.COD,
            CustomerPaidAmount = 50000,
            Items = [new PosCheckoutItemRequest { ProductId = 1, Quantity = 1 }]
        }, allowManualDiscount: true);
        Assert.True(invalidMethod.IsFailure);
    }

    [Fact]
    public async Task PosService_FullDiscountZeroTotal_DoesNotThrow500()
    {
        var orderRepo = new Mock<IOrderRepository>();
        var customerRepo = new Mock<ICustomerRepository>();
        var prodRepo = new Mock<IRepository<Product, int>>();
        var invRepo = new Mock<IRepository<DomainInventory, int>>();
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<bool>>>(), default))
            .Returns<Func<CancellationToken, Task<bool>>, CancellationToken>((fn, ct) => fn(ct));
        var mediator = new Mock<IMediator>();

        var product = new Product("SKU-1", "Sua", 50000, 30000, 1);
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(product, 1);
        var inv = new DomainInventory(1);
        inv.AddStock(10);
        var customer = new Customer(Guid.NewGuid(), "KH-RETAIL", "Khach le", "r@local", "0900");
        typeof(BaseEntity<int>).GetProperty("Id")?.SetValue(customer, 1);

        prodRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Product, bool>>>(), default)).ReturnsAsync([product]);
        invRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<DomainInventory, bool>>>(), default)).ReturnsAsync([inv]);
        customerRepo.Setup(r => r.GetListAsync(It.IsAny<System.Linq.Expressions.Expression<Func<Customer, bool>>>(), default)).ReturnsAsync([customer]);
        orderRepo.Setup(r => r.GenerateOrderCodeAsync()).ReturnsAsync("ORD-FREE");

        var service = new PosService(orderRepo.Object, customerRepo.Object, prodRepo.Object, invRepo.Object, uow.Object, mediator.Object);

        var result = await service.CheckoutAsync(Guid.NewGuid(), "Admin", new PosCheckoutRequest
        {
            PaymentMethod = PaymentMethod.Cash,
            DiscountAmount = 50000,
            CustomerPaidAmount = 0,
            Items = [new PosCheckoutItemRequest { ProductId = 1, Quantity = 1 }]
        }, allowManualDiscount: true);

        Assert.True(result.IsSuccess);
        Assert.Equal(0m, result.Value.TotalAmount);
    }

}
