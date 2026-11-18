using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StockFlow.Application.Features.Reviews.DTOs;
using StockFlow.Application.Features.Reviews.Services;

namespace StockFlow.API.Controllers;

[ApiController]
[Route("api/admin/reviews")]
[Authorize(Roles = "Admin,Staff")]
public class AdminReviewsController(IProductReviewService reviewService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetReviews([FromQuery] AdminReviewQuery query, CancellationToken cancellationToken)
    {
        var result = await reviewService.GetAdminReviewsAsync(query, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);
        return Ok(new { items = result.Value.Items, totalCount = result.Value.TotalCount });
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateReviewStatusRequest request, CancellationToken cancellationToken)
    {
        var result = await reviewService.UpdateReviewStatusAsync(id, request.Status, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteReview(int id, CancellationToken cancellationToken)
    {
        var result = await reviewService.DeleteReviewAsync(id, cancellationToken);
        if (!result.IsSuccess) return BadRequest(result.Error);
        return NoContent();
    }
}
