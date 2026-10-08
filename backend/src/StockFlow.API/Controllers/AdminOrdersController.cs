using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Domain.Enums;

namespace StockFlow.API.Controllers
{
    [Route("api/admin/orders")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AdminOrdersController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public AdminOrdersController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllOrders([FromQuery] OrderListQuery query)
        {
            var result = await _orderService.GetAllOrdersAsync(query);

            if (result.IsSuccess)
                return Ok(result.Value);
            return BadRequest(result.Error);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetOrderById(int id)
        {
            var result = await _orderService.GetOrderByIdAsync(id);

            if (result.IsSuccess)
                return Ok(result.Value);
            return NotFound(result.Error);
        }

        [HttpPatch("{id}/confirm")]
        public async Task<IActionResult> ConfirmOrder(int id)
        {
            var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Confirmed, userId);

            if (result.IsSuccess)
                return NoContent();
            return BadRequest(result.Error);
        }

        [HttpPatch("{id}/processing")]
        public async Task<IActionResult> ProcessOrder(int id)
        {
            var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Processing, userId);

            if (result.IsSuccess)
                return NoContent();
            return BadRequest(result.Error);
        }

        [HttpPatch("{id}/shipped")]
        public async Task<IActionResult> ShipOrder(int id)
        {
            var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Shipped, userId);

            if (result.IsSuccess)
                return NoContent();
            return BadRequest(result.Error);
        }

        [HttpPatch("{id}/complete")]
        public async Task<IActionResult> CompleteOrder(int id)
        {
            var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Completed, userId);

            if (result.IsSuccess)
                return NoContent();
            return BadRequest(result.Error);
        }

        [HttpPost("{id}/cancel")]
        public async Task<IActionResult> CancelOrder(int id)
        {
            var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? Guid.Empty.ToString());
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Cancelled, userId);

            if (result.IsSuccess)
                return NoContent();
            return BadRequest(result.Error);
        }
    }
}
