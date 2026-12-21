using FluentValidation;
using Moq;
using StockFlow.Application.Abstractions.Persistence;
using StockFlow.Application.Features.StoreSettings.DTOs;
using StockFlow.Application.Features.StoreSettings.Services;
using StockFlow.Application.Features.StoreSettings.Validators;
using StockFlow.Domain.Entities;
using Xunit;

namespace StockFlow.UnitTests.Application.Features.StoreSettings;

public class StoreSettingServiceTests
{
    private readonly Mock<IRepository<StoreSetting, int>> _repoMock = new();
    private readonly Mock<IUnitOfWork> _uowMock = new();
    private readonly IValidator<UpdateStoreSettingRequest> _validator = new UpdateStoreSettingValidator();
    private readonly StoreSettingService _service;

    public StoreSettingServiceTests()
    {
        _service = new StoreSettingService(_repoMock.Object, _uowMock.Object, _validator);
    }

    [Fact]
    public async Task GetAsync_WhenEmpty_ReturnsDefaultSettings()
    {
        _repoMock.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(Array.Empty<StoreSetting>());

        var result = await _service.GetAsync();

        Assert.True(result.IsSuccess);
        Assert.Equal("VCB", result.Value.BankCode);
        Assert.False(string.IsNullOrWhiteSpace(result.Value.BankAccount));
    }

    [Fact]
    public async Task UpdateAsync_WithValidBankConfig_PersistsNormalizedValues()
    {
        var existing = StoreSetting.CreateDefault();
        _repoMock.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new[] { existing });

        var request = new UpdateStoreSettingRequest
        {
            StoreName = "My Shop",
            Slogan = "Fresh",
            Hotline = "0909000111",
            Email = "shop@test.vn",
            Address = "HCM",
            ReceiptFooter = "Thanks",
            ReturnPolicy = "24h",
            BankCode = "mb",
            BankName = "MBBank",
            BankAccount = "999888777",
            BankOwner = "nguyen van a"
        };

        var result = await _service.UpdateAsync(request);

        Assert.True(result.IsSuccess);
        Assert.Equal("MB", result.Value.BankCode);
        Assert.Equal("999888777", result.Value.BankAccount);
        Assert.Equal("NGUYEN VAN A", result.Value.BankOwner);
        _uowMock.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WithInvalidBankAccount_ReturnsValidationError()
    {
        var request = new UpdateStoreSettingRequest
        {
            StoreName = "My Shop",
            BankCode = "VCB",
            BankName = "Vietcombank",
            BankAccount = "12", // quá ngắn
            BankOwner = "SHOP"
        };

        var result = await _service.UpdateAsync(request);

        Assert.True(result.IsFailure);
        Assert.Equal("Validation.StoreSetting.Invalid", result.Error.Code);
    }
}
