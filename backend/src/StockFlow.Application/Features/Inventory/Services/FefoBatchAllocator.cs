using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;

namespace StockFlow.Application.Features.Inventory.Services;

public record BatchAllocation(InventoryBatch Batch, int Quantity);

/// <summary>
/// Phân bổ xuất kho theo nguyên tắc FEFO (First Expired, First Out):
/// ưu tiên lô Active còn hạn sử dụng có ExpiryDate sớm nhất.
/// </summary>
public static class FefoBatchAllocator
{
    public static IReadOnlyList<BatchAllocation> Allocate(
        IEnumerable<InventoryBatch> batches,
        int requestedQuantity,
        DateTime asOfUtc)
    {
        if (requestedQuantity <= 0)
            throw new ArgumentException("Số lượng phân bổ phải lớn hơn 0.", nameof(requestedQuantity));

        var today = asOfUtc.Date;
        var candidates = batches
            .Where(b => b.Status == BatchStatus.Active
                        && b.AvailableQuantity > 0
                        && (!b.ExpiryDate.HasValue || b.ExpiryDate.Value.Date >= today))
            .OrderBy(b => b.ExpiryDate ?? DateTime.MaxValue)
            .ThenBy(b => b.Id)
            .ToList();

        var allocations = new List<BatchAllocation>();
        var remaining = requestedQuantity;

        foreach (var batch in candidates)
        {
            if (remaining == 0) break;

            var take = Math.Min(batch.AvailableQuantity, remaining);
            allocations.Add(new BatchAllocation(batch, take));
            remaining -= take;
        }

        if (remaining > 0)
        {
            throw new BusinessRuleException($"Không đủ tồn kho còn hạn sử dụng (thiếu {remaining} đơn vị).");
        }

        return allocations;
    }
}
