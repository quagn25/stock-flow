namespace StockFlow.Domain.Entities;
public class Category : BaseEntity<int>
{

    public string Name {get; private set;} = string.Empty;
    public string? Description {get; private set;}
    public bool IsActive {get; private set;}

    public ICollection<Product> Products {get; private set;} = new List<Product>();
    private Category(){}
    public Category(string name, string? description = null)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException("Category name cannot be empty.", nameof(name));
        }
        Name = name.Trim();
        Description = description?.Trim();
        IsActive = true;
    }

    // cap nhat thong tin danh muc
    public void UpdateInformation(string name, string? description)
    {
        if (string.IsNullOrWhiteSpace(name)) 
            throw new ArgumentException("Category cannot be empty ", nameof(name));
        Name = name.Trim();
        Description = description?.Trim();
        UpdatedAt = DateTime.UtcNow;
    }

    //chuyen doi trang thai
    public void Deactivate()
    {
        IsActive = false;
        UpdatedAt = DateTime.UtcNow;
    }
    
    public void Activate()
    {
        IsActive = true;
        UpdatedAt = DateTime.UtcNow;
    }

}
