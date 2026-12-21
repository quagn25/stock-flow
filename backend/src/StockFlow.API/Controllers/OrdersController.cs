using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Domain.Enums;
using System.Security.Claims;

namespace StockFlow.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public OrdersController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        private Guid GetUserId()
        {
            var userIdString = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            {
                throw new UnauthorizedAccessException("User ID is missing or invalid in token.");
            }
            return userId;
        }

        [HttpPost]
        public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest request)
        {
            var userId = GetUserId();
            var result = await _orderService.CreateOrderAsync(userId, request);
            
            if (result.IsSuccess)
                return CreatedAtAction(nameof(GetMyOrderById), new { id = result.Value.Id }, result.Value);
            return BadRequest(result.Error);
        }

        [HttpGet]
        public async Task<IActionResult> GetMyOrders([FromQuery] OrderListQuery query)
        {
            var userId = GetUserId();
            var result = await _orderService.GetMyOrdersAsync(userId, query);
            
            if (result.IsSuccess)
                return Ok(result.Value);
            return BadRequest(result.Error);
        }

        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetMyOrderById(long id)
        {
            var userId = GetUserId();
            var result = await _orderService.GetMyOrderByIdAsync(userId, id);
            
            if (result.IsSuccess)
                return Ok(result.Value);
            return NotFound(result.Error);
        }

        [HttpPost("{id:long}/cancel")]
        public async Task<IActionResult> CancelMyOrder(long id)
        {
            var userId = GetUserId();
            var result = await _orderService.CancelMyOrderAsync(userId, id);

            if (result.IsSuccess)
                return Ok(result.Value);
            if (result.Error.Code.StartsWith("NotFound.", StringComparison.Ordinal))
                return NotFound(result.Error);
            return BadRequest(result.Error);
        }
    }
}
