using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.Customers.DTOs;
using StockFlow.Application.Features.Customers.Repositories;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.Customers.Services;

public class CustomerService : ICustomerService
{
    private readonly ICustomerRepository _customerRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CustomerService(ICustomerRepository customerRepository, IUnitOfWork unitOfWork)
    {
        _customerRepository = customerRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Result<CustomerAddressDto>> CreateAddressAsync(Guid userId, CreateCustomerAddressRequest request)
    {
        var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        // If it's the first address, force it to be default
        bool isDefault = request.IsDefault || !customer.CustomerAddresses.Any();

        if (isDefault)
        {
            foreach (var addr in customer.CustomerAddresses)
            {
                addr.SetDefault(false);
            }
        }

        var newAddress = new CustomerAddress(
            customer.Id,
            request.RecipientName,
            request.Phone,
            request.AddressLine,
            request.Ward,
            request.District,
            request.Province,
            isDefault);

        customer.CustomerAddresses.Add(newAddress);
        _customerRepository.Update(customer);
        await _unitOfWork.SaveChangesAsync();

        var resultDto = new CustomerAddressDto
        {
            Id = newAddress.Id,
            RecipientName = newAddress.RecipientName,
            Phone = newAddress.Phone,
            AddressLine = newAddress.AddressLine,
            Ward = newAddress.Ward,
            District = newAddress.District,
            Province = newAddress.Province,
            IsDefault = newAddress.IsDefault
        };

        return Result<CustomerAddressDto>.Success(resultDto);
    }

    public async Task<Result> DeleteAddressAsync(Guid userId, int addressId)
    {
        var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        var address = customer.CustomerAddresses.FirstOrDefault(a => a.Id == addressId);
        if (address == null)
            return Error.NotFound("Address.NotFound", "Không tìm thấy địa chỉ.");

        customer.CustomerAddresses.Remove(address);

        // If we deleted the default address, set another one to default if exists
        if (address.IsDefault && customer.CustomerAddresses.Any())
        {
            customer.CustomerAddresses.First().SetDefault(true);
        }

        _customerRepository.Update(customer);
        await _unitOfWork.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result<CustomerSummaryDto>> GetCustomerByIdAsync(int id)
    {
        var customer = await _customerRepository.GetByIdAsync(id);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy khách hàng.");

        return Result<CustomerSummaryDto>.Success(new CustomerSummaryDto
        {
            Id = customer.Id,
            UserId = customer.UserId,
            CustomerCode = customer.CustomerCode,
            FullName = customer.FullName,
            Email = customer.Email,
            PhoneNumber = customer.PhoneNumber,
            CreatedAt = customer.CreatedAt
        });
    }

    public async Task<Result<PagedList<CustomerSummaryDto>>> GetCustomersAsync(CustomerListQuery query)
    {
        var (items, totalCount) = await _customerRepository.GetPagedCustomersAsync(query);

        var dtos = items.Select(x => new CustomerSummaryDto
        {
            Id = x.Id,
            UserId = x.UserId,
            CustomerCode = x.CustomerCode,
            FullName = x.FullName,
            Email = x.Email,
            PhoneNumber = x.PhoneNumber,
            TotalOrders = x.Orders.Count,
            CreatedAt = x.CreatedAt
        }).ToList();

        return Result<PagedList<CustomerSummaryDto>>.Success(
            new PagedList<CustomerSummaryDto>(dtos, totalCount, query.PageNumber, query.PageSize)
        );
    }

    public async Task<Result<IEnumerable<CustomerAddressDto>>> GetMyAddressesAsync(Guid userId)
    {
        var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        var dtos = customer.CustomerAddresses.Select(a => new CustomerAddressDto
        {
            Id = a.Id,
            RecipientName = a.RecipientName,
            Phone = a.Phone,
            AddressLine = a.AddressLine,
            Ward = a.Ward,
            District = a.District,
            Province = a.Province,
            IsDefault = a.IsDefault
        });

        return Result<IEnumerable<CustomerAddressDto>>.Success(dtos);
    }

    public async Task<Result<CustomerProfileDto>> GetMyProfileAsync(Guid userId)
    {
        var customer = await _customerRepository.GetByUserIdAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        return Result<CustomerProfileDto>.Success(new CustomerProfileDto
        {
            Id = customer.Id,
            UserId = customer.UserId,
            CustomerCode = customer.CustomerCode,
            FullName = customer.FullName,
            Email = customer.Email,
            PhoneNumber = customer.PhoneNumber
        });
    }

    public async Task<Result> SetDefaultAddressAsync(Guid userId, int addressId)
    {
        var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        var address = customer.CustomerAddresses.FirstOrDefault(a => a.Id == addressId);
        if (address == null)
            return Error.NotFound("Address.NotFound", "Không tìm thấy địa chỉ.");

        foreach (var addr in customer.CustomerAddresses)
        {
            addr.SetDefault(false);
        }

        address.SetDefault(true);
        _customerRepository.Update(customer);
        await _unitOfWork.SaveChangesAsync();

        return Result.Success();
    }

    public async Task<Result> UpdateAddressAsync(Guid userId, int addressId, UpdateCustomerAddressRequest request)
    {
        var customer = await _customerRepository.GetByUserIdWithAddressesAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        var address = customer.CustomerAddresses.FirstOrDefault(a => a.Id == addressId);
        if (address == null)
            return Error.NotFound("Address.NotFound", "Không tìm thấy địa chỉ.");

        if (request.IsDefault && !address.IsDefault)
        {
            foreach (var addr in customer.CustomerAddresses)
            {
                addr.SetDefault(false);
            }
            address.SetDefault(true);
        }
        else if (!request.IsDefault && address.IsDefault)
        {
            // Cannot unset default if it's the only one
            if (customer.CustomerAddresses.Count > 1)
            {
                address.SetDefault(false);
                customer.CustomerAddresses.First(a => a.Id != addressId).SetDefault(true);
            }
        }

        address.Update(request.RecipientName, request.Phone, request.AddressLine, request.Ward, request.District, request.Province);

        _customerRepository.Update(customer);
        await _unitOfWork.SaveChangesAsync();
        return Result.Success();
    }

    public async Task<Result> UpdateMyProfileAsync(Guid userId, UpdateCustomerProfileRequest request)
    {
        var customer = await _customerRepository.GetByUserIdAsync(userId);
        if (customer == null)
            return Error.NotFound("Customer.NotFound", "Không tìm thấy hồ sơ khách hàng.");

        customer.UpdateProfile(request.FullName, request.PhoneNumber);

        _customerRepository.Update(customer);
        await _unitOfWork.SaveChangesAsync();
        return Result.Success();
    }
}
