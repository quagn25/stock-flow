namespace StockFlow.Domain.Entities;

public class StoreSetting : BaseEntity<int>
{
    public string StoreName { get; private set; } = string.Empty;
    public string Slogan { get; private set; } = string.Empty;
    public string Hotline { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Address { get; private set; } = string.Empty;
    public string ReceiptFooter { get; private set; } = string.Empty;
    public string ReturnPolicy { get; private set; } = string.Empty;
    public string BankCode { get; private set; } = string.Empty;
    public string BankName { get; private set; } = string.Empty;
    public string BankAccount { get; private set; } = string.Empty;
    public string BankOwner { get; private set; } = string.Empty;

    private StoreSetting() { }

    public StoreSetting(
        string storeName,
        string slogan,
        string hotline,
        string email,
        string address,
        string receiptFooter,
        string returnPolicy,
        string bankCode,
        string bankName,
        string bankAccount,
        string bankOwner)
    {
        Update(storeName, slogan, hotline, email, address, receiptFooter, returnPolicy, bankCode, bankName, bankAccount, bankOwner);
    }

    public static StoreSetting CreateDefault() => new(
        storeName: "VEGIST ORGANIC MART",
        slogan: "Nông sản sạch chuẩn VietGAP & GlobalGAP",
        hotline: "1900 6868",
        email: "contact@vegist.vn",
        address: "123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM",
        receiptFooter: "CẢM ƠN QUÝ KHÁCH VÀ HẸN GẶP LẠI!",
        returnPolicy: "Đổi trả trong vòng 24h đối với hàng tươi sống có hóa đơn",
        bankCode: "VCB",
        bankName: "Vietcombank",
        bankAccount: "1029384756",
        bankOwner: "CTY TNHH VEGIST VIET NAM"
    );

    public void Update(
        string storeName,
        string slogan,
        string hotline,
        string email,
        string address,
        string receiptFooter,
        string returnPolicy,
        string bankCode,
        string bankName,
        string bankAccount,
        string bankOwner)
    {
        if (string.IsNullOrWhiteSpace(storeName))
            throw new ArgumentException("StoreName is required", nameof(storeName));
        if (string.IsNullOrWhiteSpace(bankCode))
            throw new ArgumentException("BankCode is required", nameof(bankCode));
        if (string.IsNullOrWhiteSpace(bankAccount))
            throw new ArgumentException("BankAccount is required", nameof(bankAccount));
        if (string.IsNullOrWhiteSpace(bankOwner))
            throw new ArgumentException("BankOwner is required", nameof(bankOwner));

        StoreName = storeName.Trim();
        Slogan = slogan?.Trim() ?? string.Empty;
        Hotline = hotline?.Trim() ?? string.Empty;
        Email = email?.Trim() ?? string.Empty;
        Address = address?.Trim() ?? string.Empty;
        ReceiptFooter = receiptFooter?.Trim() ?? string.Empty;
        ReturnPolicy = returnPolicy?.Trim() ?? string.Empty;
        BankCode = bankCode.Trim().ToUpperInvariant();
        BankName = bankName?.Trim() ?? string.Empty;
        BankAccount = bankAccount.Trim();
        BankOwner = bankOwner.Trim().ToUpperInvariant();
        UpdatedAt = DateTime.UtcNow;
    }
}
