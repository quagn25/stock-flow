using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.StoreSettings.DTOs;
using StockFlow.Application.Features.StoreSettings.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/store-settings")]
public class StoreSettingsController(IStoreSettingService storeSettingService) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var result = await storeSettingService.GetAsync(cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }

    [HttpPut]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update([FromBody] UpdateStoreSettingRequest request, CancellationToken cancellationToken)
    {
        var result = await storeSettingService.UpdateAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : BadRequest(result.Error);
    }
}
