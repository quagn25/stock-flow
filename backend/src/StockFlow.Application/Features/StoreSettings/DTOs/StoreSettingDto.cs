namespace StockFlow.Application.Features.StoreSettings.DTOs;

public class StoreSettingDto
{
    public string StoreName { get; set; } = string.Empty;
    public string Slogan { get; set; } = string.Empty;
    public string Hotline { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string ReceiptFooter { get; set; } = string.Empty;
    public string ReturnPolicy { get; set; } = string.Empty;
    public string BankCode { get; set; } = string.Empty;
    public string BankName { get; set; } = string.Empty;
    public string BankAccount { get; set; } = string.Empty;
    public string BankOwner { get; set; } = string.Empty;
    public DateTime? UpdatedAt { get; set; }
}

public class UpdateStoreSettingRequest
{
    public string StoreName { get; set; } = string.Empty;
    public string Slogan { get; set; } = string.Empty;
    public string Hotline { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string ReceiptFooter { get; set; } = string.Empty;
    public string ReturnPolicy { get; set; } = string.Empty;
    public string BankCode { get; set; } = string.Empty;
    public string BankName { get; set; } = string.Empty;
    public string BankAccount { get; set; } = string.Empty;
    public string BankOwner { get; set; } = string.Empty;
}
