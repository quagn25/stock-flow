using Microsoft.AspNetCore.Mvc;
using Moq;
using StockFlow.API.Controllers;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Services;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace StockFlow.UnitTests.API.Controllers
{
    public class OrdersControllerTests
    {
        private readonly Mock<IOrderService> _orderServiceMock;
        private readonly OrdersController _controller;
        private readonly Guid _userId;

        public OrdersControllerTests()
        {
            _orderServiceMock = new Mock<IOrderService>();
            _controller = new OrdersController(_orderServiceMock.Object);
            _userId = Guid.NewGuid();

            var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
            {
                new Claim(ClaimTypes.NameIdentifier, _userId.ToString())
            }, "mock"));

            _controller.ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user }
            };
        }

        [Fact]
        public async Task CreateOrder_Success_ReturnsCreatedAtAction()
        {
            var request = new CreateOrderRequest();
            var expectedDto = new OrderDto { Id = 1L };
            _orderServiceMock.Setup(s => s.CreateOrderAsync(_userId, request))
                .ReturnsAsync(Result.Success(expectedDto));

            var result = await _controller.CreateOrder(request);

            var createdResult = Assert.IsType<CreatedAtActionResult>(result);
            Assert.Equal(expectedDto, createdResult.Value);
            Assert.Equal(nameof(_controller.GetMyOrderById), createdResult.ActionName);
        }
    }
}
