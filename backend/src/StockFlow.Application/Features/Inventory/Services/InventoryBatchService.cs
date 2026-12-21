using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Inventory.Services;

public interface IInventoryBatchService
{
    Task<IReadOnlyList<InventoryBatchDto>> GetBatchesAsync(int? productId = null, BatchStatus? status = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<InventoryBatchDto>> GetExpiringBatchesAsync(int days = 30, CancellationToken cancellationToken = default);
    Task<InventoryBatchDto> CreateBatchAsync(CreateInventoryBatchRequest request, CancellationToken cancellationToken = default);
    Task QuarantineBatchAsync(long batchId, CancellationToken cancellationToken = default);
}

public class InventoryBatchService(
    IRepository<InventoryBatch, long> batchRepository,
    IUnitOfWork unitOfWork,
    IRepository<DomainInventory, int>? inventoryRepository = null) : IInventoryBatchService
{
    public async Task<IReadOnlyList<InventoryBatchDto>> GetBatchesAsync(
        int? productId = null,
        BatchStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        var batches = await batchRepository.GetListAsync(
            b => (!productId.HasValue || b.ProductId == productId.Value)
                 && (!status.HasValue || b.Status == status.Value),
            cancellationToken);

        var today = DateTime.UtcNow.Date;
        return batches
            .OrderBy(b => b.ExpiryDate ?? DateTime.MaxValue)
            .ThenBy(b => b.Id)
            .Select(b => MapToDto(b, today))
            .ToList();
    }

    public async Task<IReadOnlyList<InventoryBatchDto>> GetExpiringBatchesAsync(
        int days = 30,
        CancellationToken cancellationToken = default)
    {
        if (days < 0 || days > 3650) throw new ArgumentOutOfRangeException(nameof(days), "Days must be between 0 and 3650.");

        var today = DateTime.UtcNow.Date;
        var cutoff = today.AddDays(days);

        var batches = await batchRepository.GetListAsync(
            b => b.Status == BatchStatus.Active
                 && b.Quantity > 0
                 && b.ExpiryDate.HasValue
                 && b.ExpiryDate.Value.Date <= cutoff,
            cancellationToken);

        return batches
            .OrderBy(b => b.ExpiryDate)
            .Select(b => MapToDto(b, today))
            .ToList();
    }

    public async Task<InventoryBatchDto> CreateBatchAsync(
        CreateInventoryBatchRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(request.BatchNumber))
            throw new BusinessRuleException("Mã lô hàng không được để trống.");

        var normalizedBatchNumber = request.BatchNumber.Trim().ToUpperInvariant();
        var existing = await batchRepository.FirstOrDefaultAsync(
            b => b.ProductId == request.ProductId && b.BatchNumber == normalizedBatchNumber,
            cancellationToken);

        if (existing != null)
            throw new BusinessRuleException($"Lô {request.BatchNumber} của sản phẩm #{request.ProductId} đã tồn tại.");

        var batch = new InventoryBatch(
            request.ProductId,
            request.BatchNumber,
            request.Quantity,
            request.UnitCost,
            request.ManufacturingDate,
            request.ExpiryDate);

        await batchRepository.AddAsync(batch, cancellationToken);

        if (inventoryRepository != null && request.Quantity > 0)
        {
            var inventory = await inventoryRepository.FirstOrDefaultAsync(i => i.ProductId == request.ProductId, cancellationToken);
            if (inventory == null)
            {
                inventory = new DomainInventory(request.ProductId);
                inventory.AddStock(request.Quantity);
                await inventoryRepository.AddAsync(inventory, cancellationToken);
            }
            else
            {
                inventory.AddStock(request.Quantity);
                inventoryRepository.Update(inventory);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(batch, DateTime.UtcNow.Date);
    }

    public async Task QuarantineBatchAsync(long batchId, CancellationToken cancellationToken = default)
    {
        var batch = await batchRepository.GetByIdAsync(batchId, cancellationToken)
            ?? throw new NotFoundException("InventoryBatch", batchId);

        if (batch.ReservedQuantity > 0)
            throw new BusinessRuleException($"Không thể cách ly lô {batch.BatchNumber} vì đang có {batch.ReservedQuantity} đơn vị được giữ chỗ.");

        if (inventoryRepository != null && batch.Status == BatchStatus.Active && batch.Quantity > 0)
        {
            var inventory = await inventoryRepository.FirstOrDefaultAsync(i => i.ProductId == batch.ProductId, cancellationToken);
            if (inventory != null)
            {
                if (inventory.Quantity - batch.Quantity < inventory.ReservedQuantity)
                {
                    throw new BusinessRuleException($"Không thể cách ly lô {batch.BatchNumber} vì tồn khả dụng còn lại không đủ cho {inventory.ReservedQuantity} đơn vị đang giữ chỗ.");
                }
                inventory.RemoveStock(batch.Quantity);
                inventoryRepository.Update(inventory);
            }
        }

        batch.Quarantine();
        batchRepository.Update(batch);
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private static InventoryBatchDto MapToDto(InventoryBatch b, DateTime today) => new()
    {
        Id = b.Id,
        ProductId = b.ProductId,
        BatchNumber = b.BatchNumber,
        ManufacturingDate = b.ManufacturingDate,
        ExpiryDate = b.ExpiryDate,
        Quantity = b.Quantity,
        ReservedQuantity = b.ReservedQuantity,
        AvailableQuantity = b.AvailableQuantity,
        UnitCost = b.UnitCost,
        Status = b.Status,
        DaysUntilExpiry = b.ExpiryDate.HasValue ? (int)(b.ExpiryDate.Value.Date - today).TotalDays : null
    };
}
