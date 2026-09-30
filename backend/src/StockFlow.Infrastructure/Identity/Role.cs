using Microsoft.AspNetCore.Identity;
namespace StockFlow.Infrastructure.Identity;

public class Role : IdentityRole<Guid>
{
    public string? Description { get; set; }

    public ICollection<UserRole> UserRoles { get; set; }
        = new List<UserRole>();
}