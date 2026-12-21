using System.Security.Cryptography;
using MediatR;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.PurchaseOrders.DTOs;
using StockFlow.Application.Features.PurchaseOrders.Events;
using StockFlow.Application.Features.PurchaseOrders.Repositories;
using StockFlow.Domain.Entities;

using DomainInventory = StockFlow.Domain.Entities.Inventory;

namespace StockFlow.Application.Features.PurchaseOrders.Services;

public class PurchaseOrderService(
    IPurchaseOrderRepository purchaseOrderRepository,
    IRepository<Supplier, int> supplierRepository,
    IRepository<Product, int> productRepository,
    IRepository<DomainInventory, int> inventoryRepository,
    IRepository<InventoryTransaction, long> inventoryTransactionRepository,
    IUnitOfWork unitOfWork,
    IMediator? mediator = null,
    IRepository<InventoryBatch, long>? batchRepository = null) : IPurchaseOrderService
{
    public async Task<Result<IEnumerable<PurchaseOrderDto>>> GetPurchaseOrdersAsync(PurchaseOrderListQuery query, CancellationToken cancellationToken = default)
    {
        var pos = await purchaseOrderRepository.GetPurchaseOrdersWithSupplierAsync(query, cancellationToken);
        var dtos = pos.Select(MapToDto).ToList();
        return dtos;
    }

    public async Task<Result<PurchaseOrderDto>> GetPurchaseOrderByIdAsync(long id, CancellationToken cancellationToken = default)
    {
        var po = await purchaseOrderRepository.GetPurchaseOrderWithDetailsAsync(id, cancellationToken);

        if (po == null)
            return Error.NotFound("PurchaseOrder.NotFound", "Không tìm thấy đơn đặt hàng.");

        return MapToDto(po);
    }

    public async Task<Result<PurchaseOrderDto>> CreateDraftAsync(CreatePurchaseOrderDraftRequest request, Guid currentUserId, CancellationToken cancellationToken = default)
    {
        // 1. Kiểm tra Supplier
        var supplier = await supplierRepository.GetByIdAsync(request.SupplierId, cancellationToken);
        if (supplier == null)
            return Error.NotFound("Supplier.NotFound", "Không tìm thấy nhà cung cấp.");

        if (!supplier.IsActive)
            return Error.Validation("Supplier.Inactive", "Không thể tạo đơn hàng từ nhà cung cấp đã ngừng hoạt động.");

        // 2. Validate Items & Prepare PurchaseOrderItems
        var productIds = request.Items.Select(x => x.ProductId).Distinct().ToList();
        
        var productsList = await productRepository.GetListAsync(p => productIds.Contains(p.Id), cancellationToken);
        var dbProducts = productsList.ToDictionary(p => p.Id);

        if (dbProducts.Count != productIds.Count)
        {
            return Error.Validation("Product.NotFound", "Một hoặc nhiều sản phẩm không tồn tại.");
        }

        foreach (var p in dbProducts.Values)
        {
            if (!p.IsActive)
                return Error.Validation("Product.Inactive", $"Sản phẩm {p.SKU} đang bị vô hiệu hóa.");
        }

        // 3. Sinh POCode duy nhất
        var code = GeneratePOCode();

        var po = new PurchaseOrder(
            poCode: code,
            supplierId: request.SupplierId,
            createdByUserId: currentUserId,
            expectedDeliveryDate: request.ExpectedDeliveryDate
        );

        var poItems = request.Items.Select(item => new PurchaseOrderItem(
            purchaseOrderId: 0, // EF Core sẽ tự map khi thêm vào ICollection
            productId: item.ProductId,
            quantity: item.Quantity,
            unitCost: item.UnitCost
        )).ToList();

        po.ReplaceItems(poItems);

        await purchaseOrderRepository.AddAsync(po, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        // Map DTO
        var dto = MapToDto(po);
        dto.SupplierName = supplier.Name;
        // The items in `po` don't have Product loaded yet, but we have `dbProducts`.
        foreach(var dtoItem in dto.Items)
        {
            if (dbProducts.TryGetValue(dtoItem.ProductId, out var prod))
            {
                dtoItem.ProductName = prod.Name;
                dtoItem.SKU = prod.SKU;
            }
        }

        return dto;
    }

    public async Task<Result> UpdateDraftAsync(long id, UpdatePurchaseOrderDraftRequest request, CancellationToken cancellationToken = default)
    {
        var po = await purchaseOrderRepository.GetPurchaseOrderWithDetailsAsync(id, cancellationToken);
        
        if (po == null)
            return Error.NotFound("PurchaseOrder.NotFound", "Không tìm thấy đơn đặt hàng.");

        if (po.Status != Domain.Enums.PurchaseOrderStatus.Draft)
            return Error.Validation("PurchaseOrder.NotDraft", "Chỉ có thể chỉnh sửa đơn hàng ở trạng thái Nháp.");

        // Check Products
        var productIds = request.Items.Select(x => x.ProductId).Distinct().ToList();
        var productsList = await productRepository.GetListAsync(p => productIds.Contains(p.Id), cancellationToken);
        var dbProducts = productsList.ToDictionary(p => p.Id);

        if (dbProducts.Count != productIds.Count)
        {
            return Error.Validation("Product.NotFound", "Một hoặc nhiều sản phẩm không tồn tại.");
        }

        foreach (var p in dbProducts.Values)
        {
            if (!p.IsActive)
                return Error.Validation("Product.Inactive", $"Sản phẩm {p.SKU} đang bị vô hiệu hóa.");
        }

        var poItems = request.Items.Select(item => new PurchaseOrderItem(
            purchaseOrderId: po.Id,
            productId: item.ProductId,
            quantity: item.Quantity,
            unitCost: item.UnitCost
        )).ToList();

        po.UpdateExpectedDeliveryDate(request.ExpectedDeliveryDate);
        po.ReplaceItems(poItems);

        purchaseOrderRepository.Update(po);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ConfirmAsync(long id, CancellationToken cancellationToken = default)
    {
        var po = await purchaseOrderRepository.GetPurchaseOrderWithDetailsAsync(id, cancellationToken);
        if (po == null) return Error.NotFound("PurchaseOrder.NotFound", "Không tìm thấy đơn đặt hàng.");

        po.Confirm();
        purchaseOrderRepository.Update(po);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> CancelAsync(long id, CancellationToken cancellationToken = default)
    {
        var po = await purchaseOrderRepository.GetPurchaseOrderWithDetailsAsync(id, cancellationToken);
        if (po == null) return Error.NotFound("PurchaseOrder.NotFound", "Không tìm thấy đơn đặt hàng.");

        po.Cancel();
        purchaseOrderRepository.Update(po);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> ReceiveAsync(long id, Guid currentUserId, CancellationToken cancellationToken = default)
    {
        var po = await purchaseOrderRepository.GetPurchaseOrderWithDetailsAsync(id, cancellationToken);
        if (po == null) return Error.NotFound("PurchaseOrder.NotFound", "Không tìm thấy đơn đặt hàng.");

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            // Nhận hàng:
            // 1. Chuyển state
            po.Receive(DateTime.UtcNow);

            // 2. Cập nhật tồn kho (Inventory) & Giá vốn bình quân gia quyền (WAC)
            var productIds = po.PurchaseOrderItems.Select(x => x.ProductId).Distinct().OrderBy(x => x).ToList();

            var inventories = await inventoryRepository.GetListAsync(i => productIds.Contains(i.ProductId), ct) ?? Array.Empty<DomainInventory>();
            var inventoryMap = inventories.ToDictionary(x => x.ProductId);

            var products = await productRepository.GetListAsync(p => productIds.Contains(p.Id), ct) ?? Array.Empty<Product>();
            var productMap = products.ToDictionary(p => p.Id);

            foreach (var item in po.PurchaseOrderItems.OrderBy(x => x.ProductId))
            {
                if (!inventoryMap.TryGetValue(item.ProductId, out var inventory))
                {
                    // Nếu chưa có trong bảng Inventory thì tạo mới
                    inventory = new DomainInventory(item.ProductId);
                    await inventoryRepository.AddAsync(inventory, ct);
                    inventoryMap[item.ProductId] = inventory;
                }

                var oldQuantity = inventory.Quantity;
                inventory.AddStock(item.Quantity);

                if (productMap.TryGetValue(item.ProductId, out var product))
                {
                    var totalQuantity = oldQuantity + item.Quantity;
                    var weightedAverageCost = totalQuantity <= 0
                        ? item.UnitCost
                        : Math.Round(((oldQuantity * product.CostPrice) + (item.Quantity * item.UnitCost)) / totalQuantity, 2, MidpointRounding.AwayFromZero);
                    product.UpdateCostPrice(weightedAverageCost);
                    productRepository.Update(product);
                }

                if (batchRepository != null && item.Quantity > 0)
                {
                    var batchCode = $"{po.POCode}-{item.ProductId}".ToUpperInvariant();
                    var existingBatch = await batchRepository.FirstOrDefaultAsync(
                        b => b.ProductId == item.ProductId && b.BatchNumber == batchCode,
                        ct);
                    if (existingBatch == null)
                    {
                        var batch = new InventoryBatch(
                            item.ProductId,
                            batchCode,
                            item.Quantity,
                            item.UnitCost,
                            manufacturingDate: po.ReceivedDate);
                        await batchRepository.AddAsync(batch, ct);
                    }
                }

                // 3. Ghi log Transaction
                var transaction = new InventoryTransaction(
                    productId: item.ProductId,
                    type: Domain.Enums.TransactionType.Import,
                    quantityChange: item.Quantity,
                    quantityAfter: inventory.Quantity,
                    createdByUserId: currentUserId,
                    purchaseOrderId: po.Id,
                    note: $"Nhập kho từ đơn hàng {po.POCode}"
                );
                await inventoryTransactionRepository.AddAsync(transaction, ct);
            }

            purchaseOrderRepository.Update(po);
            await unitOfWork.SaveChangesAsync(ct);
            return true;
        }, cancellationToken);

        if (mediator != null)
        {
            await mediator.Publish(new POReceivedEvent(po, currentUserId), cancellationToken);
        }

        return Result.Success();
    }

    private static string GeneratePOCode()
    {
        // Format: PO-YYYYMMDDHHMMSS-XXXX (an toàn hơn Random dùng chung, giảm rủi ro trùng mã)
        var timestamp = DateTime.UtcNow.ToString("yyyyMMddHHmmss");
        var suffix = RandomNumberGenerator.GetInt32(1000, 10000);
        return $"PO-{timestamp}-{suffix}";
    }

    private static PurchaseOrderDto MapToDto(PurchaseOrder po)
    {
        return new PurchaseOrderDto
        {
            Id = po.Id,
            POCode = po.POCode,
            SupplierId = po.SupplierId,
            SupplierName = po.Supplier?.Name ?? string.Empty,
            Status = po.Status,
            TotalAmount = po.TotalAmount,
            ExpectedDeliveryDate = po.ExpectedDeliveryDate,
            ReceivedDate = po.ReceivedDate,
            CreatedByUserId = po.CreatedByUserId,
            CreatedAt = po.CreatedAt,
            UpdatedAt = po.UpdatedAt,
            Items = po.PurchaseOrderItems.Select(i => new PurchaseOrderItemDto
            {
                ProductId = i.ProductId,
                ProductName = i.Product?.Name ?? string.Empty,
                SKU = i.Product?.SKU ?? string.Empty,
                Quantity = i.Quantity,
                UnitCost = i.UnitCost,
                SubTotal = i.SubTotal
            }).ToList()
        };
    }
}
