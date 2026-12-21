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

    public static async Task<bool> SeedAdminUserAsync(
        UserManager<User> userManager,
        string? adminPassword,
        string adminEmail = "admin@stockflow.vn")
    {
        if (string.IsNullOrWhiteSpace(adminPassword))
        {
            return false;
        }

        var adminUser = await userManager.FindByEmailAsync(adminEmail);
        if (adminUser == null)
        {
            adminUser = new User
            {
                Id = Guid.NewGuid(),
                UserName = adminEmail,
                Email = adminEmail,
                EmailConfirmed = true,
                FullName = "Quản trị viên Hệ thống",
                PhoneNumber = "0988888888",
                IsActive = true
            };

            var createResult = await userManager.CreateAsync(adminUser, adminPassword);
            if (createResult.Succeeded)
            {
                await userManager.AddToRoleAsync(adminUser, "Admin");
                return true;
            }
        }

        return false;
    }
}
