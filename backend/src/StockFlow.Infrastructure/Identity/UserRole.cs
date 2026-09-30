using Microsoft.AspNetCore.Identity;
namespace StockFlow.Infrastructure.Identity;

public class UserRole : IdentityUserRole<Guid>
{
    public User User { get; set; } = null!;

    public Role Role { get; set; } = null!;
}