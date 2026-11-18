using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Domain.Enums;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace StockFlow.UnitTests.API.Controllers
{
    public class AdminOrdersControllerTests
    {
        private readonly Mock<IOrderService> _orderServiceMock;
        private readonly AdminOrdersController _controller;

        public AdminOrdersControllerTests()
        {
            _orderServiceMock = new Mock<IOrderService>();
            _controller = new AdminOrdersController(_orderServiceMock.Object);

            var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
            {
                new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString())
            }, "mock"));

            _controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user }
            };
        }

        [Fact]
        public async Task ConfirmOrder_Success_ReturnsOk()
        {
            var orderId = 1L;
            var expectedDto = new OrderDto { Id = orderId, Status = OrderStatus.Confirmed };
            _orderServiceMock.Setup(s => s.UpdateOrderStatusAsync(orderId, OrderStatus.Confirmed, It.IsAny<Guid>()))
                .ReturnsAsync(Result.Success(expectedDto));

            var result = await _controller.ConfirmOrder(orderId);

            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(expectedDto, okResult.Value);
        }

        [Fact]
        public async Task CancelOrder_Success_ReturnsOk()
        {
            var orderId = 1L;
            var expectedDto = new OrderDto { Id = orderId, Status = OrderStatus.Cancelled };
            _orderServiceMock.Setup(s => s.UpdateOrderStatusAsync(orderId, OrderStatus.Cancelled, It.IsAny<Guid>()))
                .ReturnsAsync(Result.Success(expectedDto));

            var result = await _controller.CancelOrder(orderId);

            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal(expectedDto, okResult.Value);
        }
    }
}
