using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Suppliers.DTOs;

namespace StockFlow.Application.Features.Suppliers.Services;

public interface ISupplierService
{
    Task<Result<IEnumerable<SupplierDto>>> GetSuppliersAsync(SupplierListQuery query, CancellationToken cancellationToken = default);
    Task<Result<SupplierDto>> GetSupplierByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Result<SupplierDto>> CreateSupplierAsync(CreateSupplierRequest request, CancellationToken cancellationToken = default);
    Task<Result> UpdateSupplierAsync(int id, UpdateSupplierRequest request, CancellationToken cancellationToken = default);
    Task<Result> ActivateSupplierAsync(int id, CancellationToken cancellationToken = default);
    Task<Result> DeactivateSupplierAsync(int id, CancellationToken cancellationToken = default);
}
