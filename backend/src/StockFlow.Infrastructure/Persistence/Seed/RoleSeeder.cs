using Microsoft.AspNetCore.Identity;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Seed;

public static class RoleSeeder
{
    public static async Task SeedRolesAsync(RoleManager<Role> roleManager)
    {
        var roles = new[] { "Admin", "Staff", "Customer" };

        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new Role 
                { 
                    Name = role,
                    Description = $"{role} role created via seeder"
                });
            }
        }
    }
}
