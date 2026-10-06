using StockFlow.Application.Common.Models;
using StockFlow.Application.DTOs.Auth;

namespace StockFlow.Application.Interfaces
{
    public interface IAuthService
    {
        // Chỉ định nghĩa chữ ký hàm
    Task<Result<AuthResponse>> RegisterAsync(RegisterRequest request);
    }
}