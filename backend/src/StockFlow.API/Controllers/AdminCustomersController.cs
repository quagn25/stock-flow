using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Services;

namespace StockFlow.API.Controllers;

[Route("api/admin/customers")]
[ApiController]
[Authorize(Roles = "Admin")]
public class AdminCustomersController : ControllerBase
{
    private readonly ICustomerService _customerService;

    public AdminCustomersController(ICustomerService customerService)
    {
        _customerService = customerService;
    }

    [HttpGet]
    public async Task<IActionResult> GetCustomers([FromQuery] CustomerListQuery query)
    {
        var result = await _customerService.GetCustomersAsync(query);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return Ok(result.Value);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetCustomerById(int id)
    {
        var result = await _customerService.GetCustomerByIdAsync(id);
        if (!result.IsSuccess) return BadRequest(new { result.Error });
        return Ok(result.Value);
    }
}
