using MediatR;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Inventory.DTOs;
using StockFlow.Application.Features.Inventory.Events;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Domain.Exceptions;
using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.Inventory.Services;

public class InventoryService : IInventoryService
{
    private readonly IInventoryRepository _inventoryRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IMediator? _mediator;

    public InventoryService(
        IInventoryRepository inventoryRepository,
        IUnitOfWork unitOfWork,
        IMediator? mediator = null)
    {
        _inventoryRepository = inventoryRepository;
        _unitOfWork = unitOfWork;
        _mediator = mediator;
    }

    public Task<PagedList<InventoryDto>> GetListAsync(InventoryListQuery query, CancellationToken cancellationToken = default)
    {
        return _inventoryRepository.GetListAsync(query, cancellationToken);
    }

    public async Task<InventoryDetailDto> GetDetailAsync(int productId, CancellationToken cancellationToken = default)
    {
        var inventory = await _inventoryRepository.GetByProductIdAsync(productId, cancellationToken);
        if (inventory == null)
            throw new NotFoundException("Inventory", productId);

        return new InventoryDetailDto
        {
            ProductId = inventory.ProductId,
            ProductSKU = inventory.Product.SKU,
            ProductName = inventory.Product.Name,
            Quantity = inventory.Quantity,
            MinimumStock = inventory.MinimumStock
        };
    }

    public Task<PagedList<InventoryTransactionDto>> GetTransactionsAsync(InventoryTransactionQuery query, CancellationToken cancellationToken = default)
    {
        return _inventoryRepository.GetTransactionsAsync(query, cancellationToken);
    }

    public Task<PagedList<InventoryDto>> GetLowStockAlertsAsync(LowStockQuery query, CancellationToken cancellationToken = default)
    {
        return _inventoryRepository.GetLowStockAsync(query, cancellationToken);
    }

    public async Task UpdateMinimumStockAsync(UpdateMinimumStockRequest request, CancellationToken cancellationToken = default)
    {
        var inventory = await _inventoryRepository.GetByProductIdWithLockAsync(request.ProductId, cancellationToken);
        if (inventory == null)
        {
            inventory = new DomainInventory(request.ProductId, request.MinimumStock);
            await _inventoryRepository.AddAsync(inventory, cancellationToken);
        }
        else
        {
            inventory.UpdateMinimumStock(request.MinimumStock);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task AdjustInventoryAsync(Guid userId, AdjustInventoryRequest request, CancellationToken cancellationToken = default)
    {
        if (request.QuantityChange == 0)
            throw new BusinessRuleException("Số lượng điều chỉnh không được bằng 0.");

        var inventory = await _inventoryRepository.GetByProductIdWithLockAsync(request.ProductId, cancellationToken);
        
        if (inventory == null)
        {
            if (request.QuantityChange < 0)
                throw new BusinessRuleException("Không thể điều chỉnh giảm khi sản phẩm chưa có tồn kho.");
                
            inventory = new DomainInventory(request.ProductId);
            await _inventoryRepository.AddAsync(inventory, cancellationToken);
        }

        var oldQuantity = inventory.Quantity;

        if (request.QuantityChange > 0)
        {
            inventory.AddStock(request.QuantityChange);
        }
        else if (request.QuantityChange < 0)
        {
            inventory.RemoveStock(Math.Abs(request.QuantityChange));
        }

        var transactionType = request.QuantityChange > 0 ? TransactionType.AdjustmentIn : TransactionType.AdjustmentOut;
        
        var transaction = new InventoryTransaction(
            inventory.ProductId,
            transactionType,
            request.QuantityChange,
            inventory.Quantity,
            userId,
            null,
            null,
            request.Note
        );

        await _inventoryRepository.AddTransactionAsync(transaction, cancellationToken);
        if (request.QuantityChange < 0)
        {
            await CheckLowStockAsync(inventory, cancellationToken);
        }
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task ManualIssueAsync(Guid userId, ManualIssueRequest request, CancellationToken cancellationToken = default)
    {
        var inventory = await _inventoryRepository.GetByProductIdWithLockAsync(request.ProductId, cancellationToken);
        if (inventory == null)
            throw new BusinessRuleException("Sản phẩm chưa có tồn kho để xuất.");

        var oldQuantity = inventory.Quantity;
        inventory.RemoveStock(request.Quantity);

        var transaction = new InventoryTransaction(
            inventory.ProductId,
            TransactionType.ManualIssue,
            -request.Quantity,
            inventory.Quantity,
            userId,
            null,
            null,
            request.Note
        );

        await _inventoryRepository.AddTransactionAsync(transaction, cancellationToken);
        await CheckLowStockAsync(inventory, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task StocktakeAsync(Guid userId, StocktakeRequest request, CancellationToken cancellationToken = default)
    {
        var inventory = await _inventoryRepository.GetByProductIdWithLockAsync(request.ProductId, cancellationToken);
        
        if (inventory == null)
        {
            if (request.CountedQuantity == 0)
                throw new BusinessRuleException("Sản phẩm chưa có tồn kho, không cần kiểm kê về 0.");
                
            inventory = new DomainInventory(request.ProductId);
            await _inventoryRepository.AddAsync(inventory, cancellationToken);
        }

        var quantityChange = request.CountedQuantity - inventory.Quantity;
        
        if (quantityChange == 0)
            throw new BusinessRuleException("Số lượng kiểm kê bằng với tồn kho hiện tại, không có chênh lệch.");

        if (quantityChange > 0)
        {
            inventory.AddStock(quantityChange);
        }
        else
        {
            inventory.RemoveStock(Math.Abs(quantityChange));
        }

        var transactionType = quantityChange > 0 ? TransactionType.AdjustmentIn : TransactionType.AdjustmentOut;
        
        var transaction = new InventoryTransaction(
            inventory.ProductId,
            transactionType,
            quantityChange,
            inventory.Quantity,
            userId,
            null,
            null,
            request.Note
        );

        await _inventoryRepository.AddTransactionAsync(transaction, cancellationToken);
        if (quantityChange < 0)
        {
            await CheckLowStockAsync(inventory, cancellationToken);
        }
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    private async Task CheckLowStockAsync(DomainInventory inventory, CancellationToken ct)
    {
        if (_mediator != null && inventory.Quantity <= inventory.MinimumStock)
        {
            var productName = inventory.Product?.Name ?? $"Sản phẩm #{inventory.ProductId}";
            await _mediator.Publish(new LowStockAlertEvent(inventory.ProductId, productName, inventory.Quantity, inventory.MinimumStock), ct);
        }
    }
}
