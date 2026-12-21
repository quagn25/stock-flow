using FluentValidation;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Common.Models;
using StockFlow.Application.Features.StoreSettings.DTOs;
using StockFlow.Domain.Entities;

namespace StockFlow.Application.Features.StoreSettings.Services;

public interface IStoreSettingService
{
    Task<Result<StoreSettingDto>> GetAsync(CancellationToken cancellationToken = default);
    Task<Result<StoreSettingDto>> UpdateAsync(UpdateStoreSettingRequest request, CancellationToken cancellationToken = default);
}

public class StoreSettingService(
    IRepository<StoreSetting, int> repository,
    IUnitOfWork unitOfWork,
    IValidator<UpdateStoreSettingRequest> validator) : IStoreSettingService
{
    public async Task<Result<StoreSettingDto>> GetAsync(CancellationToken cancellationToken = default)
    {
        var all = await repository.GetAllAsync(cancellationToken);
        var setting = all.FirstOrDefault() ?? StoreSetting.CreateDefault();
        return MapToDto(setting);
    }

    public async Task<Result<StoreSettingDto>> UpdateAsync(
        UpdateStoreSettingRequest request,
        CancellationToken cancellationToken = default)
    {
        var validation = await validator.ValidateAsync(request, cancellationToken);
        if (!validation.IsValid)
        {
            return Error.Validation("StoreSetting.Invalid", validation.Errors.First().ErrorMessage);
        }

        var all = await repository.GetAllAsync(cancellationToken);
        var setting = all.FirstOrDefault();

        if (setting == null)
        {
            setting = new StoreSetting(
                request.StoreName,
                request.Slogan,
                request.Hotline,
                request.Email,
                request.Address,
                request.ReceiptFooter,
                request.ReturnPolicy,
                request.BankCode,
                request.BankName,
                request.BankAccount,
                request.BankOwner);
            await repository.AddAsync(setting, cancellationToken);
        }
        else
        {
            setting.Update(
                request.StoreName,
                request.Slogan,
                request.Hotline,
                request.Email,
                request.Address,
                request.ReceiptFooter,
                request.ReturnPolicy,
                request.BankCode,
                request.BankName,
                request.BankAccount,
                request.BankOwner);
            repository.Update(setting);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToDto(setting);
    }

    private static StoreSettingDto MapToDto(StoreSetting s) => new()
    {
        StoreName = s.StoreName,
        Slogan = s.Slogan,
        Hotline = s.Hotline,
        Email = s.Email,
        Address = s.Address,
        ReceiptFooter = s.ReceiptFooter,
        ReturnPolicy = s.ReturnPolicy,
        BankCode = s.BankCode,
        BankName = s.BankName,
        BankAccount = s.BankAccount,
        BankOwner = s.BankOwner,
        UpdatedAt = s.UpdatedAt ?? s.CreatedAt
    };
}
