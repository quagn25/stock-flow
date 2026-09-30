using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _context;

    public HealthController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("check-database")]
    public async Task<IActionResult> CheckDatabase()
    {
        try
        {
            // 1. Kiểm tra xem có thể kết nối vật lý tới MySQL được không
            var canConnect = await _context.Database.CanConnectAsync();
            
            if (canConnect)
            {
                // 2. Thử truy vấn một bảng để xem cấu trúc bảng (mapping) có khớp không
                // Nếu bảng chưa có hoặc sai tên cột, đoạn này sẽ ném ra Exception
                var productCount = await _context.Products.CountAsync();
                
                return Ok(new 
                { 
                    Success = true,
                    Message = "Kết nối Database thành công và cấu trúc bảng đã hợp lệ!", 
                    TotalProductsInDatabase = productCount
                });
            }

            return StatusCode(500, new 
            { 
                Success = false, 
                Message = "Không thể kết nối đến Database. Hãy kiểm tra lại ConnectionString." 
            });
        }
        catch (Exception ex)
        {
            // Nếu có lỗi mapping (sai tên cột, thiếu bảng...), nó sẽ văng lỗi chi tiết ra đây
            return StatusCode(500, new 
            { 
                Success = false, 
                Message = "Database kết nối được nhưng cấu trúc bảng đang bị lỗi (Mapping sai).",
                ErrorDetail = ex.Message,
                InnerException = ex.InnerException?.Message
            });
        }
    }
}
