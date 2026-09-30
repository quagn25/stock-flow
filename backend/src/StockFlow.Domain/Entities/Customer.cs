namespace StockFlow.Domain.Entities;

public class Customer : BaseEntity<int>
{
    // Chỉ lưu Id dạng Guid để liên kết với User ở Infrastructure, không chứa Navigation Property User
    public Guid UserId { get; set; } 
    public string CustomerCode { get; private set; } = string.Empty;

    // Navigation Properties trong phạm vi Domain
    public ICollection<CustomerAddress> CustomerAddresses { get; private set; } = new List<CustomerAddress>();
    public ICollection<Order> Orders { get; private set; } = new List<Order>();
}