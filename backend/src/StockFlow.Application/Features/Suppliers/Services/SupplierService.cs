using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Suppliers.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Suppliers.Services;

public class SupplierService(
    IRepository<Supplier, int> supplierRepository,
    IUnitOfWork unitOfWork) : ISupplierService
{
    public async Task<Result<IEnumerable<SupplierDto>>> GetSuppliersAsync(SupplierListQuery query, CancellationToken cancellationToken = default)
    {
        var suppliers = await supplierRepository.GetAllAsync(cancellationToken);
        
        // Apply filters
        var queryable = suppliers.AsQueryable();
        
        if (!string.IsNullOrWhiteSpace(query.SearchTerm))
        {
            var search = query.SearchTerm.Trim().ToLowerInvariant();
            queryable = queryable.Where(s => 
                s.SupplierCode.ToLower().Contains(search) || 
                s.Name.ToLower().Contains(search) || 
                (s.Phone != null && s.Phone.Contains(search)));
        }

        if (query.IsActive.HasValue)
        {
            queryable = queryable.Where(s => s.IsActive == query.IsActive.Value);
        }

        // We can do pagination if necessary
        // For simplicity, just return the filtered list as DTOs
        var dtos = queryable
            .OrderByDescending(s => s.CreatedAt)
            .Select(MapToDto)
            .ToList();

        return dtos;
    }

    public async Task<Result<SupplierDto>> GetSupplierByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var supplier = await supplierRepository.GetByIdAsync(id, cancellationToken);

        if (supplier == null)
            return Error.NotFound("Supplier.NotFound", "Không tìm thấy nhà cung cấp.");

        return MapToDto(supplier);
    }

    public async Task<Result<SupplierDto>> CreateSupplierAsync(CreateSupplierRequest request, CancellationToken cancellationToken = default)
    {
        var codeUpper = request.SupplierCode.Trim().ToUpperInvariant();

        // Check unique code
        var codeExists = await supplierRepository
            .AnyAsync(s => s.SupplierCode == codeUpper, cancellationToken);
            
        if (codeExists)
            return Error.Conflict("Conflict.Supplier.CodeExists", "Mã nhà cung cấp này đã tồn tại.");

        var supplier = new Supplier(
            supplierCode: request.SupplierCode,
            name: request.Name,
            contactName: request.ContactName,
            phone: request.Phone,
            email: request.Email,
            address: request.Address
        );

        await supplierRepository.AddAsync(supplier, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(supplier);
    }

    public async Task<Result> UpdateSupplierAsync(int id, UpdateSupplierRequest request, CancellationToken cancellationToken = default)
    {
        var supplier = await supplierRepository.GetByIdAsync(id, cancellationToken);
        if (supplier == null)
            return Error.NotFound("Supplier.NotFound", "Không tìm thấy nhà cung cấp.");

        supplier.UpdateInformation(
            name: request.Name,
            contactName: request.ContactName,
            phone: request.Phone,
            email: request.Email,
            address: request.Address
        );

        supplierRepository.Update(supplier);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ActivateSupplierAsync(int id, CancellationToken cancellationToken = default)
    {
        var supplier = await supplierRepository.GetByIdAsync(id, cancellationToken);
        if (supplier == null)
            return Error.NotFound("Supplier.NotFound", "Không tìm thấy nhà cung cấp.");

        if (supplier.IsActive)
            return Result.Success();

        supplier.Activate();
        supplierRepository.Update(supplier);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    public async Task<Result> DeactivateSupplierAsync(int id, CancellationToken cancellationToken = default)
    {
        var supplier = await supplierRepository.GetByIdAsync(id, cancellationToken);
        if (supplier == null)
            return Error.NotFound("Supplier.NotFound", "Không tìm thấy nhà cung cấp.");

        if (!supplier.IsActive)
            return Result.Success();

        supplier.Deactivate();
        supplierRepository.Update(supplier);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }

    private static SupplierDto MapToDto(Supplier supplier)
    {
        return new SupplierDto
        {
            Id = supplier.Id,
            SupplierCode = supplier.SupplierCode,
            Name = supplier.Name,
            ContactName = supplier.ContactName,
            Phone = supplier.Phone,
            Email = supplier.Email,
            Address = supplier.Address,
            IsActive = supplier.IsActive,
            CreatedAt = supplier.CreatedAt,
            UpdatedAt = supplier.UpdatedAt
        };
    }
}
