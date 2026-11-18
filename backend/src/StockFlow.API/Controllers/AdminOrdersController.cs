using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

using StockFlow.Application.Features.Orders.DTOs;
using StockFlow.Application.Features.Orders.Services;
using StockFlow.Application.Common.Models;
using StockFlow.Domain.Enums;

namespace StockFlow.API.Controllers
{
    [Route("api/admin/orders")]
    [ApiController]
    [Authorize(Roles = "Admin,Staff")]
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
        public async Task<IActionResult> GetOrderById(long id)
        {
            var result = await _orderService.GetOrderByIdAsync(id);

            if (result.IsSuccess)
                return Ok(result.Value);
            if (result.Error.Code.Contains("NotFound"))
                return NotFound(result.Error);
            return BadRequest(result.Error);
        }

        private Guid GetUserId()
        {
            var nameIdentifier = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(nameIdentifier) || !Guid.TryParse(nameIdentifier, out var userId))
            {
                throw new UnauthorizedAccessException("Người dùng chưa được xác thực hoặc token không hợp lệ.");
            }
            return userId;
        }

        private IActionResult HandleError(Error error)
        {
            if (error.Code.Contains("NotFound"))
                return NotFound(error);
            if (error.Code.Contains("Conflict") || error.Code.Contains("Concurrency"))
                return Conflict(error);
            return BadRequest(error);
        }

        [HttpPatch("{id}/confirm")]
        public async Task<IActionResult> ConfirmOrder(long id)
        {
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Confirmed, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }

        [HttpPatch("{id}/processing")]
        public async Task<IActionResult> ProcessOrder(long id)
        {
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Processing, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }

        [HttpPatch("{id}/shipped")]
        public async Task<IActionResult> ShipOrder(long id)
        {
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Shipped, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }

        [HttpPatch("{id}/complete")]
        public async Task<IActionResult> CompleteOrder(long id)
        {
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Completed, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }

        [HttpPost("{id}/cancel")]
        public async Task<IActionResult> CancelOrder(long id)
        {
            var result = await _orderService.UpdateOrderStatusAsync(id, OrderStatus.Cancelled, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }
        [HttpPatch("{id}/shipping")]
        public async Task<IActionResult> UpdateShipping(long id, [FromBody] UpdateShippingDetailsRequest request)
        {
            var result = await _orderService.UpdateShippingDetailsAsync(id, request, GetUserId());

            if (result.IsSuccess)
                return Ok(result.Value);
            return HandleError(result.Error);
        }
    }
}