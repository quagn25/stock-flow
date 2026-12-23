namespace StockFlow.Domain.Entities;

public class Customer : BaseEntity<int>
{
    // Chỉ lưu Id dạng Guid để liên kết với User ở Infrastructure, không chứa Navigation Property User
    public Guid UserId { get; private set; } 
    public string CustomerCode { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string PhoneNumber { get; private set; } = string.Empty;

    // Navigation Properties trong phạm vi Domain
    public ICollection<CustomerAddress> CustomerAddresses { get; private set; } = new List<CustomerAddress>();
    public ICollection<Order> Orders { get; private set; } = new List<Order>();

    private Customer() { }

    public Customer(Guid userId, string customerCode, string fullName, string email, string phoneNumber)
    {
        UserId = userId;
        CustomerCode = customerCode;
        FullName = fullName;
        Email = email;
        PhoneNumber = phoneNumber;
    }

    public void UpdateProfile(string fullName, string phoneNumber)
    {
        FullName = fullName;
        PhoneNumber = phoneNumber;
    }

    public void UpdateEmail(string email)
    {
        Email = email;
    }
}