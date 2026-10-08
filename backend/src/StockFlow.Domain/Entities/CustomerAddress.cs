namespace StockFlow.Domain.Entities
{
    public class CustomerAddress : BaseEntity<int>
    {
        public int CustomerId { get; private set; }
        public string RecipientName { get; private set; } = string.Empty;
        public string Phone { get; private set; } = string.Empty;
        public string AddressLine { get; private set; } = string.Empty;
        public string Ward { get; private set; } = string.Empty;
        public string District { get; private set; } = string.Empty;
        public string Province { get; private set; } = string.Empty;
        public bool IsDefault { get; private set; }

        // Navigation Properties đã được trả lại!
        public Customer Customer { get; private set; } = null!;

        private CustomerAddress() { }

        public CustomerAddress(int customerId, string recipientName, string phone, string addressLine, string ward, string district, string province, bool isDefault = false)
        {
            if (customerId <= 0) throw new ArgumentException("Invalid CustomerId", nameof(customerId));
            if (string.IsNullOrWhiteSpace(recipientName)) throw new ArgumentException("RecipientName is required", nameof(recipientName));
            if (string.IsNullOrWhiteSpace(phone)) throw new ArgumentException("Phone is required", nameof(phone));
            if (string.IsNullOrWhiteSpace(addressLine)) throw new ArgumentException("AddressLine is required", nameof(addressLine));

            CustomerId = customerId;
            RecipientName = recipientName;
            Phone = phone;
            AddressLine = addressLine;
            Ward = ward;
            District = district;
            Province = province;
            IsDefault = isDefault;
        }

        public void Update(string recipientName, string phone, string addressLine, string ward, string district, string province)
        {
            RecipientName = recipientName;
            Phone = phone;
            AddressLine = addressLine;
            Ward = ward;
            District = district;
            Province = province;
        }

        public void SetDefault(bool isDefault)
        {
            IsDefault = isDefault;
        }
    }
}