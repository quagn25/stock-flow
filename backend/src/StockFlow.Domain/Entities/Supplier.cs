namespace StockFlow.Domain.Entities;

public class Supplier : BaseEntity<int>
{
    public string SupplierCode { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? ContactName { get; private set; }
    public string Phone { get; private set; } = string.Empty;
    public string? Email { get; private set; }
    public string? Address { get; private set; }
    public bool IsActive { get; private set; } = true;

    // Navigation Properties
    public ICollection<SupplierProduct> SupplierProducts { get; private set; } = [];
    public ICollection<PurchaseOrder> PurchaseOrders { get; private set; } = [];

    private Supplier() { }

    public Supplier(string supplierCode, string name, string? contactName, string phone, string? email, string? address)
    {
        if (string.IsNullOrWhiteSpace(supplierCode)) throw new ArgumentException("SupplierCode is required", nameof(supplierCode));
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Name is required", nameof(name));
        if (string.IsNullOrWhiteSpace(phone)) throw new ArgumentException("Phone is required", nameof(phone));

        SupplierCode = supplierCode;
        Name = name;
        ContactName = contactName;
        Phone = phone;
        Email = email;
        Address = address;
        IsActive = true;
    }

    public void UpdateInformation(string name, string? contactName, string phone, string? email, string? address)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Name is required", nameof(name));
        if (string.IsNullOrWhiteSpace(phone)) throw new ArgumentException("Phone is required", nameof(phone));

        Name = name;
        ContactName = contactName;
        Phone = phone;
        Email = email;
        Address = address;
    }

    public void Activate()
    {
        IsActive = true;
    }

    public void Deactivate()
    {
        IsActive = false;
    }
}
