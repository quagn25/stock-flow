using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.DTOs;

namespace StockFlow.Application.Features.Customers.Services;

public interface ICustomerService
{
    // Customer Profile
    Task<Result<CustomerProfileDto>> GetMyProfileAsync(Guid userId);
    Task<Result> UpdateMyProfileAsync(Guid userId, UpdateCustomerProfileRequest request);
    
    // Customer Address
    Task<Result<IEnumerable<CustomerAddressDto>>> GetMyAddressesAsync(Guid userId);
    Task<Result<CustomerAddressDto>> CreateAddressAsync(Guid userId, CreateCustomerAddressRequest request);
    Task<Result> UpdateAddressAsync(Guid userId, int addressId, UpdateCustomerAddressRequest request);
    Task<Result> DeleteAddressAsync(Guid userId, int addressId);
    Task<Result> SetDefaultAddressAsync(Guid userId, int addressId);

    // Admin
    Task<Result<PagedList<CustomerSummaryDto>>> GetCustomersAsync(CustomerListQuery query);
    Task<Result<CustomerSummaryDto>> GetCustomerByIdAsync(int id);
}
