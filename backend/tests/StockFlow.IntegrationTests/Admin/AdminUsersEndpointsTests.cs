using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StockFlow.Application.Features.Admin.DTOs;
using StockFlow.Domain.Entities;
using StockFlow.Infrastructure.Identity;
using StockFlow.Infrastructure.Persistence;

namespace StockFlow.IntegrationTests.Admin;

public class AdminUsersEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _baseFactory;
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public AdminUsersEndpointsTests(CustomWebApplicationFactory factory)
    {
        _baseFactory = factory;
    }

    private sealed record SeedData(
        User AdminUser,
        User StaffUser,
        User MultiRoleUser,
        User CustomerUser,
        User InactiveCustomerWithoutRow,
        Customer CustomerEntity);

    private Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactory<Program> CreateIsolatedFactory(out string dbName)
    {
        var name = $"AdminUsersTests_{Guid.NewGuid():N}";
        dbName = name;

        return _baseFactory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                var dbContextOptions = services.SingleOrDefault(
                    d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
                if (dbContextOptions != null)
                {
                    services.Remove(dbContextOptions);
                }

                var genericDbContextOptions = services.SingleOrDefault(
                    d => d.ServiceType == typeof(DbContextOptions));
                if (genericDbContextOptions != null)
                {
                    services.Remove(genericDbContextOptions);
                }

                services.AddSingleton<DbContextOptions<AppDbContext>>(_ =>
                    new DbContextOptionsBuilder<AppDbContext>()
                        .UseInMemoryDatabase(name)
                        .Options);
                services.AddSingleton<DbContextOptions>(sp =>
                    sp.GetRequiredService<DbContextOptions<AppDbContext>>());
            });
        });
    }

    private static async Task<SeedData> SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<Role>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();

        await db.Database.EnsureCreatedAsync();

        foreach (var roleName in new[] { "Admin", "Staff", "Customer" })
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new Role { Name = roleName });
            }
        }

        var t0 = new DateTime(2026, 1, 10, 8, 0, 0, DateTimeKind.Utc);

        var admin = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000010"),
            UserName = "admin-dir@test.local",
            Email = "admin-dir@test.local",
            FullName = "Quản trị Hệ thống",
            PhoneNumber = "0901000001",
            IsActive = true,
            CreatedAt = t0.AddDays(4)
        };
        await CreateUserWithRoles(userManager, admin, "Admin");

        var staff = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000020"),
            UserName = "staff-dir@test.local",
            Email = "staff-dir@test.local",
            FullName = "Nguyễn Minh An",
            PhoneNumber = "0902000002",
            IsActive = true,
            CreatedAt = t0.AddDays(3)
        };
        await CreateUserWithRoles(userManager, staff, "Staff");

        // Same CreatedAt as staff to verify Id tie-breaker ordering
        var multiRole = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000015"),
            UserName = "multi-dir@test.local",
            Email = "multi-dir@test.local",
            FullName = "Trần Đa Vai",
            PhoneNumber = "0903000003",
            IsActive = true,
            CreatedAt = t0.AddDays(3)
        };
        await CreateUserWithRoles(userManager, multiRole, "Customer", "Staff");

        var customerUser = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000030"),
            UserName = "customer-dir@test.local",
            Email = "customer-dir@test.local",
            FullName = "Lê Thị Hương",
            PhoneNumber = "0904000004",
            IsActive = true,
            CreatedAt = t0.AddDays(2)
        };
        await CreateUserWithRoles(userManager, customerUser, "Customer");

        var customerEntity = new Customer(
            customerUser.Id,
            "KH-DIR-001",
            customerUser.FullName,
            customerUser.Email!,
            customerUser.PhoneNumber!);
        db.Customers.Add(customerEntity);

        var inactiveCustomer = new User
        {
            Id = Guid.Parse("00000000-0000-0000-0000-000000000040"),
            UserName = "inactive-dir@test.local",
            Email = "inactive-dir@test.local",
            FullName = "Phạm Ngừng Hoạt Động",
            PhoneNumber = null,
            IsActive = false,
            CreatedAt = t0.AddDays(1)
        };
        await CreateUserWithRoles(userManager, inactiveCustomer, "Customer");

        await db.SaveChangesAsync();

        return new SeedData(admin, staff, multiRole, customerUser, inactiveCustomer, customerEntity);
    }

    private static async Task CreateUserWithRoles(UserManager<User> userManager, User user, params string[] roles)
    {
        var existing = await userManager.FindByEmailAsync(user.Email!);
        if (existing is null)
        {
            var createResult = await userManager.CreateAsync(user, "Test@12345!");
            Assert.True(createResult.Succeeded, string.Join("; ", createResult.Errors.Select(e => e.Description)));
            var roleResult = await userManager.AddToRolesAsync(user, roles);
            Assert.True(roleResult.Succeeded, string.Join("; ", roleResult.Errors.Select(e => e.Description)));
        }
    }

    private static HttpClient CreateRoleClient(
        Microsoft.AspNetCore.Mvc.Testing.WebApplicationFactory<Program> factory,
        string role)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Role", role);
        return client;
    }

    private sealed record PagedUsersResponse(
        List<AdminUserListItemDto> Items,
        int Page,
        int PageSize,
        int TotalCount,
        int TotalPages,
        bool HasPreviousPage,
        bool HasNextPage);

    [Fact]
    public async Task Endpoints_Anonymous_ShouldReturn401()
    {
        using var factory = _baseFactory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureTestServices(services =>
            {
                services.PostConfigure<Microsoft.AspNetCore.Authentication.AuthenticationOptions>(options =>
                {
                    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
                });
            });
        });

        var client = factory.CreateClient();
        var userId = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync($"/api/admin/users/{userId}")).StatusCode);
        Assert.Equal(
            HttpStatusCode.Unauthorized,
            (await client.PatchAsJsonAsync($"/api/admin/users/{userId}/profile", new { fullName = "Test", phoneNumber = (string?)null })).StatusCode);
    }

    [Theory]
    [InlineData("Staff")]
    [InlineData("Customer")]
    public async Task Endpoints_NonAdminRole_ShouldReturn403(string role)
    {
        using var factory = CreateIsolatedFactory(out _);
        await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, role);
        var userId = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"/api/admin/users/{userId}")).StatusCode);
        Assert.Equal(
            HttpStatusCode.Forbidden,
            (await client.PatchAsJsonAsync($"/api/admin/users/{userId}/profile", new { fullName = "Test", phoneNumber = (string?)null })).StatusCode);
    }

    [Fact]
    public async Task GetUsers_ReturnsAllRolesIncludingInactiveAndMissingCustomerRow_WithPriorityAndTieBreaker()
    {
        using var factory = CreateIsolatedFactory(out _);
        var seed = await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, "Admin");

        var response = await client.GetAsync("/api/admin/users?page=1&pageSize=20&sortBy=createdAt&sortDirection=desc");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<PagedUsersResponse>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal(5, body!.TotalCount);
        Assert.Equal(5, body.Items.Count);
        Assert.Equal(1, body.Page);
        Assert.Equal(20, body.PageSize);
        Assert.Equal(1, body.TotalPages);
        Assert.False(body.HasPreviousPage);
        Assert.False(body.HasNextPage);

        // Verify order: Admin (day 4), MultiRole (day 3, smaller Id), Staff (day 3, larger Id), Customer (day 2), Inactive (day 1)
        Assert.Equal(seed.AdminUser.Id, body.Items[0].Id);
        Assert.Equal("Admin", body.Items[0].Role);

        Assert.Equal(seed.MultiRoleUser.Id, body.Items[1].Id);
        Assert.Equal("Staff", body.Items[1].Role); // Staff > Customer display priority

        Assert.Equal(seed.StaffUser.Id, body.Items[2].Id);
        Assert.Equal("Staff", body.Items[2].Role);

        Assert.Equal(seed.CustomerUser.Id, body.Items[3].Id);
        Assert.Equal("Customer", body.Items[3].Role);

        Assert.Equal(seed.InactiveCustomerWithoutRow.Id, body.Items[4].Id);
        Assert.False(body.Items[4].IsActive);
        Assert.Equal("Customer", body.Items[4].Role);
    }

    [Fact]
    public async Task GetUsers_SearchFilterAndPagination_ShouldWorkCorrectly()
    {
        using var factory = CreateIsolatedFactory(out _);
        var seed = await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, "Admin");

        // Vietnamese search by name
        var viSearch = await client.GetFromJsonAsync<PagedUsersResponse>("/api/admin/users?search=Minh%20An", JsonOptions);
        Assert.NotNull(viSearch);
        Assert.Single(viSearch!.Items);
        Assert.Equal(seed.StaffUser.Id, viSearch.Items[0].Id);

        // Filter by role
        var staffOnly = await client.GetFromJsonAsync<PagedUsersResponse>("/api/admin/users?role=Staff", JsonOptions);
        Assert.NotNull(staffOnly);
        Assert.Equal(2, staffOnly!.TotalCount);

        // Filter by isActive=false
        var inactiveOnly = await client.GetFromJsonAsync<PagedUsersResponse>("/api/admin/users?isActive=false", JsonOptions);
        Assert.NotNull(inactiveOnly);
        Assert.Single(inactiveOnly!.Items);
        Assert.Equal(seed.InactiveCustomerWithoutRow.Id, inactiveOnly.Items[0].Id);

        // Empty search
        var empty = await client.GetFromJsonAsync<PagedUsersResponse>("/api/admin/users?search=khongtontai", JsonOptions);
        Assert.NotNull(empty);
        Assert.Empty(empty!.Items);
        Assert.Equal(0, empty.TotalCount);

        // Pagination across all pages has no duplicates/gaps
        var seen = new HashSet<Guid>();
        for (var p = 1; p <= 3; p++)
        {
            var pageRes = await client.GetFromJsonAsync<PagedUsersResponse>($"/api/admin/users?page={p}&pageSize=2&sortBy=createdAt&sortDirection=desc", JsonOptions);
            Assert.NotNull(pageRes);
            foreach (var item in pageRes!.Items)
            {
                Assert.True(seen.Add(item.Id), $"Duplicate user {item.Id} across pages.");
            }
        }
        Assert.Equal(5, seen.Count);
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=101")]
    [InlineData("sortBy=email")]
    [InlineData("sortDirection=sideways")]
    public async Task GetUsers_InvalidQueryParams_ShouldReturn400(string queryString)
    {
        using var factory = CreateIsolatedFactory(out _);
        await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, "Admin");

        var response = await client.GetAsync($"/api/admin/users?{queryString}");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task GetUserById_ReturnsDetailWithRolesAndCustomerCode_Or404()
    {
        using var factory = CreateIsolatedFactory(out _);
        var seed = await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, "Admin");

        var notFound = await client.GetAsync($"/api/admin/users/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.NotFound, notFound.StatusCode);

        var customerDetail = await client.GetFromJsonAsync<AdminUserDetailDto>(
            $"/api/admin/users/{seed.CustomerUser.Id}",
            JsonOptions);
        Assert.NotNull(customerDetail);
        Assert.Equal(seed.CustomerUser.Id, customerDetail!.Id);
        Assert.Equal("Customer", customerDetail.Role);
        Assert.Contains("Customer", customerDetail.Roles);
        Assert.Equal(seed.CustomerEntity.Id, customerDetail.CustomerId);
        Assert.Equal("KH-DIR-001", customerDetail.CustomerCode);

        var multiDetail = await client.GetFromJsonAsync<AdminUserDetailDto>(
            $"/api/admin/users/{seed.MultiRoleUser.Id}",
            JsonOptions);
        Assert.NotNull(multiDetail);
        Assert.Equal("Staff", multiDetail!.Role);
        Assert.Equal(new[] { "Staff", "Customer" }, multiDetail.Roles);
        Assert.Null(multiDetail.CustomerId);
        Assert.Null(multiDetail.CustomerCode);
    }

    [Fact]
    public async Task PatchProfile_UpdatesUserAndCustomer_HandlesConflictsAndValidation()
    {
        using var factory = CreateIsolatedFactory(out _);
        var seed = await SeedAsync(factory.Services);
        var client = CreateRoleClient(factory, "Admin");

        // 1. Update customer profile -> syncs both Users and Customers
        var originalEmail = seed.CustomerUser.Email;
        var originalIsActive = seed.CustomerUser.IsActive;
        var patchResponse = await client.PatchAsJsonAsync(
            $"/api/admin/users/{seed.CustomerUser.Id}/profile",
            new { fullName = "  Lê Thị Hương Updated  ", phoneNumber = " 0912345678 " });
        Assert.Equal(HttpStatusCode.OK, patchResponse.StatusCode);

        var updated = await patchResponse.Content.ReadFromJsonAsync<AdminUserDetailDto>(JsonOptions);
        Assert.NotNull(updated);
        Assert.Equal("Lê Thị Hương Updated", updated!.FullName);
        Assert.Equal("0912345678", updated.PhoneNumber);
        Assert.Equal(originalEmail, updated.Email);
        Assert.Equal(originalIsActive, updated.IsActive);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var customerInDb = await db.Customers.FirstAsync(c => c.UserId == seed.CustomerUser.Id);
            Assert.Equal("Lê Thị Hương Updated", customerInDb.FullName);
            Assert.Equal("0912345678", customerInDb.PhoneNumber);

            var userInDb = await db.Users.FirstAsync(u => u.Id == seed.CustomerUser.Id);
            Assert.Equal("Lê Thị Hương Updated", userInDb.FullName);
            Assert.Equal("0912345678", userInDb.PhoneNumber);
            Assert.Equal(originalEmail, userInDb.Email);
            Assert.Equal(originalIsActive, userInDb.IsActive);
        }

        // 2. Keeping own phone number succeeds
        var keepOwnPhone = await client.PatchAsJsonAsync(
            $"/api/admin/users/{seed.CustomerUser.Id}/profile",
            new { fullName = "Lê Thị Hương Same Phone", phoneNumber = "0912345678" });
        Assert.Equal(HttpStatusCode.OK, keepOwnPhone.StatusCode);

        // 3. Duplicate phone belonging to another user -> 409 Conflict
        var conflictResponse = await client.PatchAsJsonAsync(
            $"/api/admin/users/{seed.CustomerUser.Id}/profile",
            new { fullName = "Lê Thị Hương Conflict", phoneNumber = seed.StaffUser.PhoneNumber });
        Assert.Equal(HttpStatusCode.Conflict, conflictResponse.StatusCode);

        // 4. Blank phone normalizes to null on Users and "" on Customers
        var clearPhoneResponse = await client.PatchAsJsonAsync(
            $"/api/admin/users/{seed.CustomerUser.Id}/profile",
            new { fullName = "Lê Thị Hương No Phone", phoneNumber = "   " });
        Assert.Equal(HttpStatusCode.OK, clearPhoneResponse.StatusCode);
        var cleared = await clearPhoneResponse.Content.ReadFromJsonAsync<AdminUserDetailDto>(JsonOptions);
        Assert.Null(cleared!.PhoneNumber);

        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var customerInDb = await db.Customers.FirstAsync(c => c.UserId == seed.CustomerUser.Id);
            Assert.Equal(string.Empty, customerInDb.PhoneNumber);
        }

        // 5. Extra/sensitive fields rejected with 400
        var extraFieldContent = new StringContent(
            """{"fullName":"Hack Name","phoneNumber":null,"role":"Admin"}""",
            Encoding.UTF8,
            "application/json");
        var extraFieldResponse = await client.PatchAsync(
            $"/api/admin/users/{seed.CustomerUser.Id}/profile",
            extraFieldContent);
        Assert.Equal(HttpStatusCode.BadRequest, extraFieldResponse.StatusCode);

        // 6. Unknown user ID -> 404
        var notFoundResponse = await client.PatchAsJsonAsync(
            $"/api/admin/users/{Guid.NewGuid()}/profile",
            new { fullName = "Ghost User", phoneNumber = (string?)null });
        Assert.Equal(HttpStatusCode.NotFound, notFoundResponse.StatusCode);
    }
}
