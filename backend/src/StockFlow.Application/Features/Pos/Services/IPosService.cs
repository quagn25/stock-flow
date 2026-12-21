using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Pos.DTOs;

namespace StockFlow.Application.Features.Pos.Services;

public interface IPosService
{
    Task<Result<PosCheckoutResponseDto>> CheckoutAsync(Guid cashierUserId, string cashierName, PosCheckoutRequest request, bool allowManualDiscount = false);
}
