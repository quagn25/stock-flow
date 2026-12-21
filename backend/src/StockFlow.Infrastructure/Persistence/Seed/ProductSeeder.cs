using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Seed;

public static class ProductSeeder
{
    private record ProductSeedSpec(
        string Sku,
        string Name,
        string CategoryName,
        string SupplierCode,
        string Unit,
        decimal CostPrice,
        decimal SellingPrice,
        string Barcode,
        string ImageUrl,
        string Description,
        int MinimumStock,
        int MaximumStock,
        int FirstBatchQty,
        int FirstBatchMfgDaysAgo,
        int FirstBatchExpDaysFromNow,
        int SecondBatchQty = 0,
        int SecondBatchMfgDaysAgo = 0,
        int SecondBatchExpDaysFromNow = 0);

    private record CustomerSeedSpec(
        string CustomerCode,
        string FullName,
        string Email,
        string Phone,
        string Street,
        string Ward,
        string District,
        string City);

    private record OrderItemSpec(string Sku, int Quantity);

    private record OrderSeedSpec(
        string OrderCode,
        string CustomerCode,
        bool IsPos,
        int DaysAgo,
        OrderStatus Status,
        PaymentMethod PaymentMethod,
        decimal ShippingFee,
        string? CouponCode,
        decimal ManualDiscount,
        string? CarrierName,
        string? TrackingCode,
        string? Notes,
        OrderItemSpec[] Items);

    public static async Task SeedProductsAsync(
        AppDbContext context,
        string? adminPassword = null,
        string? customerPassword = null,
        string adminEmail = "admin@stockflow.vn",
        string customerEmail = "khachhang@stockflow.vn")
    {
        var nowUtc = DateTime.UtcNow;

        // -------------------------------------------------------------
        // 0. TÀI KHOẢN NỀN: ADMIN & KHÁCH HÀNG MẪU (KHÔNG HARDCODE MẬT KHẨU)
        // -------------------------------------------------------------
        var adminUser = await context.Users.FirstOrDefaultAsync(u => u.Email == adminEmail);
        if (adminUser == null && !string.IsNullOrWhiteSpace(adminPassword))
        {
            adminUser = new User
            {
                Id = Guid.NewGuid(),
                UserName = adminEmail,
                NormalizedUserName = adminEmail.ToUpperInvariant(),
                Email = adminEmail,
                NormalizedEmail = adminEmail.ToUpperInvariant(),
                EmailConfirmed = true,
                FullName = "Quản trị viên Hệ thống",
                PhoneNumber = "0988888888",
                IsActive = true,
                SecurityStamp = Guid.NewGuid().ToString("D"),
                ConcurrencyStamp = Guid.NewGuid().ToString("D")
            };
            var hasher = new PasswordHasher<User>();
            adminUser.PasswordHash = hasher.HashPassword(adminUser, adminPassword);
            context.Users.Add(adminUser);
            await context.SaveChangesAsync();

            var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Admin");
            if (adminRole != null)
            {
                context.UserRoles.Add(new UserRole { UserId = adminUser.Id, RoleId = adminRole.Id });
                await context.SaveChangesAsync();
            }
        }

        var customerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Customer");
        var customerMap = new Dictionary<string, Customer>();

        // Tài khoản khách hàng đăng nhập demo (chỉ gán mật khẩu nếu cấu hình Seed:CustomerPassword)
        var primaryCustomerUser = await context.Users.FirstOrDefaultAsync(u => u.Email == customerEmail);
        if (primaryCustomerUser == null && !string.IsNullOrWhiteSpace(customerPassword))
        {
            primaryCustomerUser = new User
            {
                Id = Guid.NewGuid(),
                UserName = customerEmail,
                NormalizedUserName = customerEmail.ToUpperInvariant(),
                Email = customerEmail,
                NormalizedEmail = customerEmail.ToUpperInvariant(),
                EmailConfirmed = true,
                FullName = "Nguyễn Văn An",
                PhoneNumber = "0901234567",
                IsActive = true,
                SecurityStamp = Guid.NewGuid().ToString("D"),
                ConcurrencyStamp = Guid.NewGuid().ToString("D")
            };
            var hasher = new PasswordHasher<User>();
            primaryCustomerUser.PasswordHash = hasher.HashPassword(primaryCustomerUser, customerPassword);
            context.Users.Add(primaryCustomerUser);
            await context.SaveChangesAsync();

            if (customerRole != null)
            {
                context.UserRoles.Add(new UserRole { UserId = primaryCustomerUser.Id, RoleId = customerRole.Id });
                await context.SaveChangesAsync();
            }
        }

        var primaryCustomer = await context.Customers.FirstOrDefaultAsync(c => c.Email == customerEmail);
        if (primaryCustomer == null && primaryCustomerUser != null)
        {
            primaryCustomer = new Customer(primaryCustomerUser.Id, "KH-2026-001", "Nguyễn Văn An", customerEmail, "0901234567");
            context.Customers.Add(primaryCustomer);
            await context.SaveChangesAsync();

            context.CustomerAddresses.Add(new CustomerAddress(
                primaryCustomer.Id,
                "Nguyễn Văn An",
                "0901234567",
                "123 Nguyễn Thị Minh Khai",
                "Phường Bến Thành",
                "Quận 1",
                "TP. Hồ Chí Minh",
                isDefault: true));
            await context.SaveChangesAsync();
        }
        if (primaryCustomer != null)
        {
            customerMap[primaryCustomer.CustomerCode] = primaryCustomer;
        }

        // Hồ sơ khách lẻ tại quầy (KH-RETAIL) + 5 khách hàng thân thiết mua lặp lại (không gán mật khẩu đăng nhập)
        var posCustomerSpecs = new List<CustomerSeedSpec>
        {
            new("KH-RETAIL", "Khách lẻ tại quầy", "khachle@stockflow.vn", "0900000000", "Tại quầy thu ngân Siêu thị mini StockFlow", "Phường Bến Nghé", "Quận 1", "TP. Hồ Chí Minh"),
            new("KH-2026-002", "Trần Thị Mai", "tran.mai@demo.stockflow.vn", "0912345678", "45 Lê Lợi", "Phường Bến Nghé", "Quận 1", "TP. Hồ Chí Minh"),
            new("KH-2026-003", "Lê Minh Tuấn", "le.tuan@demo.stockflow.vn", "0988112233", "218 Võ Văn Tần", "Phường 5", "Quận 3", "TP. Hồ Chí Minh"),
            new("KH-2026-004", "Phạm Thu Thảo", "pham.thao@demo.stockflow.vn", "0945112244", "72 Phan Xích Long", "Phường 2", "Quận Phú Nhuận", "TP. Hồ Chí Minh"),
            new("KH-2026-005", "Hoàng Quốc Dũng", "hoang.dung@demo.stockflow.vn", "0972456789", "19 Nguyễn Hữu Cảnh", "Phường 22", "Quận Bình Thạnh", "TP. Hồ Chí Minh"),
            new("KH-2026-006", "Vũ Ngọc Hằng", "vu.hang@demo.stockflow.vn", "0903889911", "88 Đường số 7", "Phường Tân Quy", "Quận 7", "TP. Hồ Chí Minh")
        };

        foreach (var spec in posCustomerSpecs)
        {
            var existingCust = await context.Customers.FirstOrDefaultAsync(c => c.CustomerCode == spec.CustomerCode);
            if (existingCust != null)
            {
                customerMap[spec.CustomerCode] = existingCust;
                continue;
            }

            var user = await context.Users.FirstOrDefaultAsync(u => u.Email == spec.Email);
            if (user == null)
            {
                user = new User
                {
                    Id = Guid.NewGuid(),
                    UserName = spec.Email,
                    NormalizedUserName = spec.Email.ToUpperInvariant(),
                    Email = spec.Email,
                    NormalizedEmail = spec.Email.ToUpperInvariant(),
                    EmailConfirmed = true,
                    FullName = spec.FullName,
                    PhoneNumber = spec.Phone,
                    IsActive = true,
                    LockoutEnabled = true,
                    SecurityStamp = Guid.NewGuid().ToString("D"),
                    ConcurrencyStamp = Guid.NewGuid().ToString("D")
                };
                context.Users.Add(user);
                await context.SaveChangesAsync();

                if (customerRole != null)
                {
                    context.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = customerRole.Id });
                    await context.SaveChangesAsync();
                }
            }

            var cust = new Customer(user.Id, spec.CustomerCode, spec.FullName, spec.Email, spec.Phone);
            context.Customers.Add(cust);
            await context.SaveChangesAsync();

            context.CustomerAddresses.Add(new CustomerAddress(
                cust.Id,
                spec.FullName,
                spec.Phone,
                spec.Street,
                spec.Ward,
                spec.District,
                spec.City,
                isDefault: true));
            await context.SaveChangesAsync();

            customerMap[spec.CustomerCode] = cust;
        }

        // -------------------------------------------------------------
        // 1. 6 NHÓM NGÀNH HÀNG SIÊU THỊ MINI / THỰC PHẨM SẠCH
        // -------------------------------------------------------------
        var categoriesData = new Dictionary<string, string>
        {
            ["Rau củ & Trái cây tươi"] = "Rau củ sạch chuẩn VietGAP và trái cây tươi nhập mới mỗi ngày",
            ["Sữa & Chế phẩm từ sữa"] = "Sữa tươi tiệt trùng, sữa chua, sữa đặc và phô mai dinh dưỡng",
            ["Đồ uống & Giải khát"] = "Nước khoáng, trà đóng chai, nước ngọt, nước tăng lực và cà phê hòa tan",
            ["Thực phẩm khô & Mì ăn liền"] = "Mì gói, gạo đặc sản, yến mạch và xúc xích tiệt trùng tiện lợi",
            ["Gia vị & Dầu ăn"] = "Nước mắm, nước tương, dầu ăn, hạt nêm và đường tinh luyện thiết yếu",
            ["Bánh kẹo & Đồ ăn vặt"] = "Bánh ngọt, bánh quy, snack khoai tây, hạt dinh dưỡng và thức uống lúa mạch"
        };

        var categoryMap = new Dictionary<string, int>();
        foreach (var (catName, catDesc) in categoriesData)
        {
            var existingCat = await context.Categories.FirstOrDefaultAsync(c => c.Name == catName);
            if (existingCat == null)
            {
                var newCat = new Category(catName, catDesc);
                context.Categories.Add(newCat);
                await context.SaveChangesAsync();
                categoryMap[catName] = newCat.Id;
            }
            else
            {
                categoryMap[catName] = existingCat.Id;
            }
        }

        // -------------------------------------------------------------
        // 2. 5 NHÀ CUNG CẤP THỰC PHẨM & FMCG
        // -------------------------------------------------------------
        var suppliersData = new List<Supplier>
        {
            new("NCC-DALAT-01", "HTX Nông sản Sạch Đà Lạt Gap", "Nguyễn Văn Hùng", "02633845112", "kinhdoanh@dalatgap.vn", "Thị trấn Thạnh Mỹ, Huyện Đơn Dương, Lâm Đồng"),
            new("NCC-VNMILK-02", "NPP Sữa & Thực phẩm Lạnh Minh Phát", "Trần Quốc Khánh", "02838294560", "minhphat.dairy@nppviet.vn", "158 Kinh Dương Vương, Quận Bình Tân, TP.HCM"),
            new("NCC-BEV-03", "Tổng kho Đồ uống & Giải khát Sài Gòn", "Lê Hoàng Nam", "02837519822", "order@saigonbeverage.vn", "KCN Tân Bình, Quận Tân Phú, TP.HCM"),
            new("NCC-FMCG-04", "Công ty TNHH Phân phối Hàng Tiêu dùng Á Châu", "Phạm Thị Kim Liên", "02839104477", "sales@achaufmcg.vn", "42 Trường Sơn, Quận Tân Bình, TP.HCM"),
            new("NCC-SNACK-05", "NPP Bánh kẹo & Đồ ăn vặt Hoàng Gia", "Đỗ Minh Quân", "02836207788", "hoanggia.snack@nppviet.vn", "96 Lũy Bán Bích, Quận Tân Phú, TP.HCM")
        };

        var supplierMap = new Dictionary<string, Supplier>();
        foreach (var supp in suppliersData)
        {
            var existingSupp = await context.Suppliers.FirstOrDefaultAsync(s => s.SupplierCode == supp.SupplierCode);
            if (existingSupp == null)
            {
                context.Suppliers.Add(supp);
                await context.SaveChangesAsync();
                supplierMap[supp.SupplierCode] = supp;
            }
            else
            {
                supplierMap[supp.SupplierCode] = existingSupp;
            }
        }

        // -------------------------------------------------------------
        // 3. 30 SẢN PHẨM SIÊU THỊ MINI CHUẨN HÓA (EAN-13 HỢP LỆ & ĐỦ LÔ FEFO)
        // -------------------------------------------------------------
        var productSpecs = new List<ProductSeedSpec>
        {
            // Nhóm 1: Rau củ & Trái cây tươi (5 SP)
            new("RAU-CACHUA-01", "Cà chua Beef Đà Lạt VietGAP khay 500g", "Rau củ & Trái cây tươi", "NCC-DALAT-01", "Khay 500g", 14000m, 22000m, "8938501000019",
                "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&q=80",
                "Cà chua Beef quả to dày cùi, trồng chuẩn VietGAP Đà Lạt, đóng khay sạch 500g.", 10, 80,
                FirstBatchQty: 26, FirstBatchMfgDaysAgo: 2, FirstBatchExpDaysFromNow: 5,
                SecondBatchQty: 20, SecondBatchMfgDaysAgo: 1, SecondBatchExpDaysFromNow: 8),

            new("RAU-XALACH-02", "Xà lách Lolo xanh thủy canh túi 300g", "Rau củ & Trái cây tươi", "NCC-DALAT-01", "Túi 300g", 12000m, 19000m, "8938501000026",
                "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=500&q=80",
                "Xà lách Lolo xanh giòn ngọt trồng thủy canh nhà kính, rửa sạch ăn sống hoặc trộn salad.", 12, 60,
                FirstBatchQty: 24, FirstBatchMfgDaysAgo: 2, FirstBatchExpDaysFromNow: 4), // Sau khi bán sẽ chạm ngưỡng Low Stock

            new("RAU-CAROT-03", "Cà rốt tươi Đà Lạt túi lưới 500g", "Rau củ & Trái cây tươi", "NCC-DALAT-01", "Túi 500g", 10000m, 16000m, "8938501000033",
                "https://images.unsplash.com/photo-1598170845058-32b9d6a5c317?w=500&q=80",
                "Cà rốt củ vừa màu cam đậm, ngọt giòn tự nhiên, thích hợp nấu canh hoặc ép nước.", 10, 80,
                FirstBatchQty: 35, FirstBatchMfgDaysAgo: 4, FirstBatchExpDaysFromNow: 14),

            new("RAU-NAMDUI-04", "Nấm đùi gà tươi hữu cơ khay 250g", "Rau củ & Trái cây tươi", "NCC-DALAT-01", "Khay 250g", 19000m, 29000m, "8938501000040",
                "https://images.unsplash.com/photo-1504470695779-7530c49db67a?w=500&q=80",
                "Nấm đùi gà thân mập giòn ngọt, bảo quản mát, dùng cho món xào và lẩu nấm.", 10, 50,
                FirstBatchQty: 10, FirstBatchMfgDaysAgo: 3, FirstBatchExpDaysFromNow: 6), // Sau khi bán sẽ hết hàng (=0) để test Out of Stock

            new("TRAI-CAMSANH-05", "Cam sành Vĩnh Long loại 1 (Kg)", "Rau củ & Trái cây tươi", "NCC-DALAT-01", "Kg", 18000m, 28000m, "8938501000057",
                "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=500&q=80",
                "Cam sành vỏ mỏng tép vàng mọng nước, giàu vitamin C, thích hợp vắt nước hàng ngày.", 15, 100,
                FirstBatchQty: 45, FirstBatchMfgDaysAgo: 3, FirstBatchExpDaysFromNow: 12),

            // Nhóm 2: Sữa & Chế phẩm từ sữa (5 SP)
            new("SUA-VNM-ITD-01", "Sữa tươi tiệt trùng Vinamilk 100% ít đường lốc 4x180ml", "Sữa & Chế phẩm từ sữa", "NCC-VNMILK-02", "Lốc", 28500m, 34000m, "8938502000018",
                "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=500&q=80",
                "Sữa tươi tiệt trùng 100% nguyên chất ít đường, lốc 4 hộp x 180ml tiện lợi cho gia đình.", 15, 120,
                FirstBatchQty: 30, FirstBatchMfgDaysAgo: 165, FirstBatchExpDaysFromNow: 12,
                SecondBatchQty: 36, SecondBatchMfgDaysAgo: 20, SecondBatchExpDaysFromNow: 160),

            new("SUA-TH-KDG-02", "Sữa tươi tiệt trùng TH True Milk không đường hộp 1L", "Sữa & Chế phẩm từ sữa", "NCC-VNMILK-02", "Hộp 1L", 33000m, 40000m, "8938502000025",
                "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=500&q=80",
                "Sữa tươi sạch TH True Milk không đường hộp lớn 1 lít, giàu canxi tự nhiên.", 12, 90,
                FirstBatchQty: 24, FirstBatchMfgDaysAgo: 150, FirstBatchExpDaysFromNow: 18,
                SecondBatchQty: 24, SecondBatchMfgDaysAgo: 15, SecondBatchExpDaysFromNow: 165),

            new("SUA-CHUA-VNM-03", "Sữa chua ăn Vinamilk có đường lốc 4x100g", "Sữa & Chế phẩm từ sữa", "NCC-VNMILK-02", "Lốc", 22000m, 27000m, "8938502000032",
                "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=500&q=80",
                "Sữa chua lên men tự nhiên giúp hỗ trợ tiêu hóa, bảo quản lạnh 6-8 độ C.", 12, 80,
                FirstBatchQty: 26, FirstBatchMfgDaysAgo: 35, FirstBatchExpDaysFromNow: 7), // Sau bán chạm Low Stock + cận date

            new("SUA-ONGTHO-04", "Sữa đặc có đường Ông Thọ đỏ lon 380g", "Sữa & Chế phẩm từ sữa", "NCC-VNMILK-02", "Lon", 21500m, 26000m, "8938502000049",
                "https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=500&q=80",
                "Sữa đặc có đường Ông Thọ nhãn đỏ thơm béo sánh mịn, pha cà phê sữa đá hoặc chấm bánh mì.", 10, 80,
                FirstBatchQty: 36, FirstBatchMfgDaysAgo: 45, FirstBatchExpDaysFromNow: 310),

            new("SUA-PHOMAI-05", "Phô mai Con Bò Cười hộp 8 miếng 112g", "Sữa & Chế phẩm từ sữa", "NCC-VNMILK-02", "Hộp", 31000m, 38000m, "8938502000056",
                "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=500&q=80",
                "Phô mai Con Bò Cười mềm mịn giàu canxi và vitamin D, hộp tròn 8 miếng dễ bóc.", 8, 60,
                FirstBatchQty: 28, FirstBatchMfgDaysAgo: 30, FirstBatchExpDaysFromNow: 150),

            // Nhóm 3: Đồ uống & Giải khát (5 SP)
            new("DUO-LAVIE-01", "Nước khoáng thiên nhiên LaVie chai 500ml", "Đồ uống & Giải khát", "NCC-BEV-03", "Chai", 3500m, 5000m, "8938503000017",
                "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=500&q=80",
                "Nước khoáng thiên nhiên đóng chai 500ml chứa 6 khoáng chất thiết yếu, giải khát mỗi ngày.", 48, 300,
                FirstBatchQty: 96, FirstBatchMfgDaysAgo: 60, FirstBatchExpDaysFromNow: 300,
                SecondBatchQty: 72, SecondBatchMfgDaysAgo: 10, SecondBatchExpDaysFromNow: 350),

            new("DUO-COCA-02", "Nước ngọt Coca-Cola vị nguyên bản lon 320ml", "Đồ uống & Giải khát", "NCC-BEV-03", "Lon", 8200m, 11000m, "8938503000024",
                "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80",
                "Nước giải khát có gas Coca-Cola lon cao 320ml, ngon hơn khi uống lạnh.", 24, 200,
                FirstBatchQty: 96, FirstBatchMfgDaysAgo: 40, FirstBatchExpDaysFromNow: 320),

            new("DUO-TRA0DO-03", "Trà xanh Không Độ vị chanh chai 455ml", "Đồ uống & Giải khát", "NCC-BEV-03", "Chai", 7800m, 10500m, "8938503000031",
                "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80",
                "Trà xanh chiết xuất từ lá trà tươi kết hợp vị chanh thanh mát giải nhiệt.", 24, 180,
                FirstBatchQty: 72, FirstBatchMfgDaysAgo: 35, FirstBatchExpDaysFromNow: 315), // Có AdjustmentOut -2

            new("DUO-REDBULL-04", "Nước tăng lực Red Bull Thái Lan lon 250ml", "Đồ uống & Giải khát", "NCC-BEV-03", "Lon", 10500m, 14000m, "8938503000048",
                "https://images.unsplash.com/photo-1622543925917-763c34d1a86e?w=500&q=80",
                "Nước tăng lực Bò Húc lon vàng 250ml bổ sung taurine và vitamin nhóm B giúp tỉnh táo.", 20, 150,
                FirstBatchQty: 60, FirstBatchMfgDaysAgo: 50, FirstBatchExpDaysFromNow: 310),

            new("DUO-CAPHEG7-05", "Cà phê hòa tan G7 3in1 Trung Nguyên hộp 18 gói", "Đồ uống & Giải khát", "NCC-BEV-03", "Hộp", 49000m, 62000m, "8938503000055",
                "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=500&q=80",
                "Cà phê hòa tan G7 3in1 đậm đà hương vị cà phê rang xay Buôn Ma Thuột, hộp 18 gói x 16g.", 8, 60,
                FirstBatchQty: 18, FirstBatchMfgDaysAgo: 40, FirstBatchExpDaysFromNow: 500), // Sau bán chạm Low Stock

            // Nhóm 4: Thực phẩm khô & Mì ăn liền (5 SP)
            new("KHO-HAOHAO-01", "Mì ăn liền Hảo Hảo tôm chua cay gói 75g", "Thực phẩm khô & Mì ăn liền", "NCC-FMCG-04", "Gói", 3700m, 4800m, "8938504000016",
                "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=500&q=80",
                "Mì gói quốc dân Hảo Hảo vị tôm chua cay sợi mì dai ngon, đóng gói 75g.", 40, 300,
                FirstBatchQty: 120, FirstBatchMfgDaysAgo: 25, FirstBatchExpDaysFromNow: 155), // Có AdjustmentIn +1

            new("KHO-OMACHI-02", "Mì khoai tây Omachi xốt bò hầm gói 80g", "Thực phẩm khô & Mì ăn liền", "NCC-FMCG-04", "Gói", 7200m, 9500m, "8938504000023",
                "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&q=80",
                "Mì sợi khoai tây không lo nóng kèm gói xốt thịt bò hầm đậm đà.", 25, 200,
                FirstBatchQty: 80, FirstBatchMfgDaysAgo: 20, FirstBatchExpDaysFromNow: 160),

            new("KHO-GAOST25-03", "Gạo thơm đặc sản ST25 Ông Cua túi 5kg", "Thực phẩm khô & Mì ăn liền", "NCC-FMCG-04", "Túi 5kg", 168000m, 210000m, "8938504000030",
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80",
                "Gạo ST25 Sóc Trăng chính gốc hạt dài trắng trong, cơm dẻo thơm mùi lá dứa tự nhiên.", 8, 60,
                FirstBatchQty: 26, FirstBatchMfgDaysAgo: 30, FirstBatchExpDaysFromNow: 240),

            new("KHO-XXVISSAN-04", "Xúc xích tiệt trùng Vissan heo gói 5 cây 175g", "Thực phẩm khô & Mì ăn liền", "NCC-FMCG-04", "Gói", 21000m, 27000m, "8938504000047",
                "https://images.unsplash.com/photo-1612392062631-94dd858cba88?w=500&q=80",
                "Xúc xích tiệt trùng thịt heo Vissan tiện lợi ăn liền hoặc chế biến kèm mì gói.", 12, 90,
                FirstBatchQty: 20, FirstBatchMfgDaysAgo: 80, FirstBatchExpDaysFromNow: 9,
                SecondBatchQty: 25, SecondBatchMfgDaysAgo: 10, SecondBatchExpDaysFromNow: 80),

            new("KHO-YENMACH-05", "Yến mạch cán dẹt Quaker Oats hộp 400g", "Thực phẩm khô & Mì ăn liền", "NCC-FMCG-04", "Hộp", 42000m, 55000m, "8938504000054",
                "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?w=500&q=80",
                "Yến mạch nguyên cám 100% giàu chất xơ hòa tan, bữa sáng dinh dưỡng nhanh gọn.", 6, 50,
                FirstBatchQty: 22, FirstBatchMfgDaysAgo: 35, FirstBatchExpDaysFromNow: 330),

            // Nhóm 5: Gia vị & Dầu ăn (5 SP)
            new("GVI-NAMNGU-01", "Nước mắm Nam Ngư Đệ Nhị chai 900ml", "Gia vị & Dầu ăn", "NCC-FMCG-04", "Chai", 27000m, 34000m, "8938505000015",
                "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80",
                "Nước mắm hài hòa vị mặn ngọt dùng chấm trực tiếp hoặc tẩm ướp món kho hằng ngày.", 10, 80,
                FirstBatchQty: 36, FirstBatchMfgDaysAgo: 40, FirstBatchExpDaysFromNow: 320),

            new("GVI-SIMPLY-02", "Dầu đậu nành nguyên chất Simply chai 1L", "Gia vị & Dầu ăn", "NCC-FMCG-04", "Chai 1L", 54000m, 66000m, "8938505000022",
                "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&q=80",
                "Dầu đậu nành 100% nguyên chất giàu Omega 3-6-9, tốt cho tim mạch, chai 1 lít.", 10, 70,
                FirstBatchQty: 18, FirstBatchMfgDaysAgo: 30, FirstBatchExpDaysFromNow: 540), // Sau bán chạm Low Stock

            new("GVI-MAGGI-03", "Nước tương đậu nành Maggi đậm đặc chai 700ml", "Gia vị & Dầu ăn", "NCC-FMCG-04", "Chai", 24000m, 31000m, "8938505000039",
                "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&q=80",
                "Nước tương lên men tự nhiên từ đậu nành bổ sung i-ốt, đậm đà hương vị truyền thống.", 10, 70,
                FirstBatchQty: 30, FirstBatchMfgDaysAgo: 50, FirstBatchExpDaysFromNow: 310),

            new("GVI-KNORR-04", "Hạt nêm Knorr thịt thăn xương ống gói 400g", "Gia vị & Dầu ăn", "NCC-FMCG-04", "Gói", 34000m, 43000m, "8938505000046",
                "https://images.unsplash.com/photo-1532336414038-cf19250c5757?w=500&q=80",
                "Hạt nêm chiết xuất từ thịt thăn, xương ống và tủy giúp nước dùng ngọt thanh tự nhiên.", 10, 70,
                FirstBatchQty: 32, FirstBatchMfgDaysAgo: 40, FirstBatchExpDaysFromNow: 320),

            new("GVI-DUONGBH-05", "Đường tinh luyện Biên Hòa túi 1kg", "Gia vị & Dầu ăn", "NCC-FMCG-04", "Túi 1kg", 23500m, 29000m, "8938505000053",
                "https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=500&q=80",
                "Đường tinh luyện trắng sạch 100% từ mía đường tự nhiên, dễ tan cho pha chế và nấu ăn.", 15, 100,
                FirstBatchQty: 40, FirstBatchMfgDaysAgo: 45, FirstBatchExpDaysFromNow: 680),

            // Nhóm 6: Bánh kẹo & Đồ ăn vặt (5 SP)
            new("BAN-CHOCOPIE-01", "Bánh ChocoPie Orion hộp 12 cái 396g", "Bánh kẹo & Đồ ăn vặt", "NCC-SNACK-05", "Hộp", 48000m, 60000m, "8938506000014",
                "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&q=80",
                "Bánh bông lan phủ socola nhân marshmallow dẻo ngọt, hộp lớn 12 cái thích hợp biếu tặng.", 10, 80,
                FirstBatchQty: 32, FirstBatchMfgDaysAgo: 25, FirstBatchExpDaysFromNow: 240),

            new("BAN-OREO-02", "Bánh quy kem vani Oreo cây 119.6g", "Bánh kẹo & Đồ ăn vặt", "NCC-SNACK-05", "Gói", 15000m, 19500m, "8938506000021",
                "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?w=500&q=80",
                "Bánh quy socola giòn rụm kẹp nhân kem vani ngọt béo, gói dài 119.6g.", 15, 100,
                FirstBatchQty: 42, FirstBatchMfgDaysAgo: 30, FirstBatchExpDaysFromNow: 270),

            new("BAN-LAYS-03", "Snack khoai tây Lay's vị tự nhiên gói 90g", "Bánh kẹo & Đồ ăn vặt", "NCC-SNACK-05", "Gói", 17500m, 23000m, "8938506000038",
                "https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=500&q=80",
                "Snack lát khoai tây tươi cắt mỏng giòn rụm vị muối tự nhiên, gói lớn 90g.", 15, 100,
                FirstBatchQty: 26, FirstBatchMfgDaysAgo: 20, FirstBatchExpDaysFromNow: 160), // Sau bán + cách ly rách bao bì -> Low Stock

            new("BAN-HATDIEU-04", "Hạt điều rang muối vỏ lụa Bình Phước hũ 250g", "Bánh kẹo & Đồ ăn vặt", "NCC-SNACK-05", "Hũ", 68000m, 92000m, "8938506000045",
                "https://images.unsplash.com/photo-1509912760195-4f5a2b00f576?w=500&q=80",
                "Hạt điều Bình Phước size W240 rang củi giữ nguyên vỏ lụa giòn bùi, đóng hũ PET 250g.", 6, 50,
                FirstBatchQty: 24, FirstBatchMfgDaysAgo: 20, FirstBatchExpDaysFromNow: 210),

            new("BAN-MILO-05", "Thức uống lúa mạch Nestlé Milo lốc 4x180ml", "Bánh kẹo & Đồ ăn vặt", "NCC-SNACK-05", "Lốc", 27500m, 33500m, "8938506000052",
                "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=500&q=80",
                "Thức uống lúa mạch ca cao giàu năng lượng Activ-Go, lốc 4 hộp x 180ml.", 12, 100,
                FirstBatchQty: 24, FirstBatchMfgDaysAgo: 150, FirstBatchExpDaysFromNow: 15,
                SecondBatchQty: 28, SecondBatchMfgDaysAgo: 18, SecondBatchExpDaysFromNow: 162)
        };

        var productMap = new Dictionary<string, Product>();
        var inventoryMap = new Dictionary<string, Inventory>();
        var batchesBySku = new Dictionary<string, List<InventoryBatch>>();

        foreach (var spec in productSpecs)
        {
            var existingProduct = await context.Products.FirstOrDefaultAsync(p => p.SKU == spec.Sku);
            if (existingProduct == null)
            {
                var product = new Product(
                    sku: spec.Sku,
                    name: spec.Name,
                    sellingPrice: spec.SellingPrice,
                    costPrice: spec.CostPrice,
                    categoryId: categoryMap[spec.CategoryName],
                    description: spec.Description,
                    imageUrl: spec.ImageUrl,
                    unit: spec.Unit,
                    barcode: spec.Barcode);

                context.Products.Add(product);
                await context.SaveChangesAsync();
                productMap[spec.Sku] = product;

                var inventory = new Inventory(product.Id, minimumStock: spec.MinimumStock, maximumStock: spec.MaximumStock);
                context.Inventories.Add(inventory);
                await context.SaveChangesAsync();
                inventoryMap[spec.Sku] = inventory;
            }
            else
            {
                productMap[spec.Sku] = existingProduct;
                var inv = await context.Inventories.FirstOrDefaultAsync(i => i.ProductId == existingProduct.Id);
                if (inv == null)
                {
                    inv = new Inventory(existingProduct.Id, minimumStock: spec.MinimumStock, maximumStock: spec.MaximumStock);
                    context.Inventories.Add(inv);
                    await context.SaveChangesAsync();
                }
                inventoryMap[spec.Sku] = inv;
            }

            batchesBySku[spec.Sku] = new List<InventoryBatch>();
        }

        // -------------------------------------------------------------
        // 4. LIÊN KẾT NHÀ CUNG CẤP - SẢN PHẨM (30/30 SKU)
        // -------------------------------------------------------------
        if (!await context.SupplierProducts.AnyAsync())
        {
            foreach (var spec in productSpecs)
            {
                var supplier = supplierMap[spec.SupplierCode];
                var product = productMap[spec.Sku];
                context.SupplierProducts.Add(new SupplierProduct(supplier.Id, product.Id, spec.CostPrice));
            }
            await context.SaveChangesAsync();
        }

        // -------------------------------------------------------------
        // 5. MÃ GIẢM GIÁ (COUPONS - 3 ĐANG HOẠT ĐỘNG + 1 HẾT HẠN)
        // -------------------------------------------------------------
        var couponMap = new Dictionary<string, Coupon>();
        if (!await context.Coupons.AnyAsync())
        {
            var coupons = new List<Coupon>
            {
                new("CHAO2026", DiscountType.Percentage, 10m, "Giảm 10% tối đa 50.000đ cho đơn từ 150.000đ",
                    maxDiscountAmount: 50000m, minOrderAmount: 150000m,
                    startDate: nowUtc.AddDays(-65), endDate: nowUtc.AddDays(90), usageLimit: 200),
                new("GIAM20K", DiscountType.FixedAmount, 20000m, "Giảm ngay 20.000đ cho đơn hàng từ 200.000đ",
                    maxDiscountAmount: null, minOrderAmount: 200000m,
                    startDate: nowUtc.AddDays(-65), endDate: nowUtc.AddDays(60), usageLimit: 100),
                new("SIEUTHI15", DiscountType.Percentage, 15m, "Ưu đãi thành viên giảm 15% tối đa 80.000đ cho đơn từ 400.000đ",
                    maxDiscountAmount: 80000m, minOrderAmount: 400000m,
                    startDate: nowUtc.AddDays(-65), endDate: nowUtc.AddDays(45), usageLimit: 80),
                new("TETHE2026", DiscountType.FixedAmount, 30000m, "Chương trình khuyến mãi cũ đã hết hạn (dùng test kiểm tra HSD mã)",
                    maxDiscountAmount: null, minOrderAmount: 250000m,
                    startDate: nowUtc.AddDays(-120), endDate: nowUtc.AddDays(-15), usageLimit: 50)
            };
            context.Coupons.AddRange(coupons);
            await context.SaveChangesAsync();
        }
        foreach (var c in await context.Coupons.ToListAsync())
        {
            couponMap[c.Code] = c;
        }

        // -------------------------------------------------------------
        // 6. ĐƠN NHẬP HÀNG (PURCHASE ORDERS), LÔ HÀNG (FEFO) & TỒN KHO NHẬP ĐẦU
        // -------------------------------------------------------------
        if (adminUser != null && !await context.PurchaseOrders.AnyAsync())
        {
            // Chia 30 SKU vào 4 phiếu nhập Received theo nhà cung cấp (từ -58 ngày đến -7 ngày)
            var receivedPoGroups = new[]
            {
                (Code: "PO-2026-001", SupplierCode: "NCC-FMCG-04", DaysAgo: 58, BatchWave: 1),
                (Code: "PO-2026-002", SupplierCode: "NCC-BEV-03", DaysAgo: 56, BatchWave: 1),
                (Code: "PO-2026-003", SupplierCode: "NCC-VNMILK-02", DaysAgo: 55, BatchWave: 1),
                (Code: "PO-2026-004", SupplierCode: "NCC-SNACK-05", DaysAgo: 54, BatchWave: 1),
                (Code: "PO-2026-005", SupplierCode: "NCC-DALAT-01", DaysAgo: 4, BatchWave: 1),
                (Code: "PO-2026-006", SupplierCode: "NCC-VNMILK-02", DaysAgo: 12, BatchWave: 2),
                (Code: "PO-2026-007", SupplierCode: "NCC-BEV-03", DaysAgo: 10, BatchWave: 2),
                (Code: "PO-2026-008", SupplierCode: "NCC-FMCG-04", DaysAgo: 9, BatchWave: 2),
                (Code: "PO-2026-009", SupplierCode: "NCC-SNACK-05", DaysAgo: 8, BatchWave: 2),
                (Code: "PO-2026-010", SupplierCode: "NCC-DALAT-01", DaysAgo: 1, BatchWave: 2)
            };

            foreach (var poSpec in receivedPoGroups)
            {
                var poDate = nowUtc.AddDays(-poSpec.DaysAgo);
                var supplier = supplierMap[poSpec.SupplierCode];

                var matchingSpecs = productSpecs
                    .Where(p => p.SupplierCode == poSpec.SupplierCode && (poSpec.BatchWave == 1 ? p.FirstBatchQty > 0 : p.SecondBatchQty > 0))
                    .ToList();

                if (matchingSpecs.Count == 0) continue;

                var po = new PurchaseOrder(poSpec.Code, supplier.Id, adminUser.Id, poDate);
                context.PurchaseOrders.Add(po);
                await context.SaveChangesAsync();

                var poItems = matchingSpecs.Select(s =>
                {
                    var qty = poSpec.BatchWave == 1 ? s.FirstBatchQty : s.SecondBatchQty;
                    return new PurchaseOrderItem(po.Id, productMap[s.Sku].Id, qty, s.CostPrice);
                }).ToList();

                po.ReplaceItems(poItems);
                po.Confirm();
                po.Receive(poDate);
                SetCreatedAt(context, po, poDate);
                await context.SaveChangesAsync();

                foreach (var s in matchingSpecs)
                {
                    var product = productMap[s.Sku];
                    var inv = inventoryMap[s.Sku];
                    var qty = poSpec.BatchWave == 1 ? s.FirstBatchQty : s.SecondBatchQty;
                    var mfgDate = poSpec.BatchWave == 1
                        ? nowUtc.Date.AddDays(-s.FirstBatchMfgDaysAgo)
                        : nowUtc.Date.AddDays(-s.SecondBatchMfgDaysAgo);
                    var expDate = poSpec.BatchWave == 1
                        ? nowUtc.Date.AddDays(s.FirstBatchExpDaysFromNow)
                        : nowUtc.Date.AddDays(s.SecondBatchExpDaysFromNow);

                    var batchCode = $"LOT-{s.Sku.Replace("-", "")}-W{poSpec.BatchWave}";
                    var batch = new InventoryBatch(product.Id, batchCode, qty, s.CostPrice, mfgDate, expDate);
                    context.InventoryBatches.Add(batch);
                    SetCreatedAt(context, batch, poDate);
                    await context.SaveChangesAsync();

                    batchesBySku[s.Sku].Add(batch);

                    inv.AddStock(qty);
                    var tx = new InventoryTransaction(
                        productId: product.Id,
                        type: TransactionType.Import,
                        quantityChange: qty,
                        quantityAfter: inv.Quantity,
                        createdByUserId: adminUser.Id,
                        purchaseOrderId: po.Id,
                        inventoryBatchId: batch.Id,
                        note: $"Nhập kho theo đơn {po.POCode} ({batch.BatchNumber}) từ {supplier.Name}");
                    context.InventoryTransactions.Add(tx);
                    SetCreatedAt(context, tx, poDate);
                }

                await context.SaveChangesAsync();
            }

            // 1 lô đã hết hạn (Expired) cho Sữa TH 1L & 1 lô cách ly (Quarantined) cho Snack Lay's để test màn hình quản lý lô
            var expiredThBatch = new InventoryBatch(
                productMap["SUA-TH-KDG-02"].Id,
                "LOT-SUATHKDG02-EXP",
                quantity: 3,
                unitCost: productMap["SUA-TH-KDG-02"].CostPrice,
                manufacturingDate: nowUtc.Date.AddDays(-185),
                expiryDate: nowUtc.Date.AddDays(-3));
            expiredThBatch.MarkExpired();
            context.InventoryBatches.Add(expiredThBatch);
            SetCreatedAt(context, expiredThBatch, nowUtc.AddDays(-55));

            var quarantinedLaysBatch = new InventoryBatch(
                productMap["BAN-LAYS-03"].Id,
                "LOT-BANLAYS03-DMG",
                quantity: 2,
                unitCost: productMap["BAN-LAYS-03"].CostPrice,
                manufacturingDate: nowUtc.Date.AddDays(-40),
                expiryDate: nowUtc.Date.AddDays(140));
            quarantinedLaysBatch.Quarantine();
            context.InventoryBatches.Add(quarantinedLaysBatch);
            SetCreatedAt(context, quarantinedLaysBatch, nowUtc.AddDays(-20));

            // Đơn nhập hàng đang vận chuyển (Ordered) cho các mã sắp hết / hết hàng
            var poOrdered = new PurchaseOrder("PO-2026-011", supplierMap["NCC-DALAT-01"].Id, adminUser.Id, nowUtc.AddDays(2));
            context.PurchaseOrders.Add(poOrdered);
            await context.SaveChangesAsync();
            poOrdered.ReplaceItems(new List<PurchaseOrderItem>
            {
                new(poOrdered.Id, productMap["RAU-NAMDUI-04"].Id, 30, productMap["RAU-NAMDUI-04"].CostPrice),
                new(poOrdered.Id, productMap["RAU-XALACH-02"].Id, 40, productMap["RAU-XALACH-02"].CostPrice)
            });
            poOrdered.Confirm();
            SetCreatedAt(context, poOrdered, nowUtc.AddDays(-1));

            // Đơn nhập hàng bản nháp (Draft) bổ sung FMCG & Sữa
            var poDraft = new PurchaseOrder("PO-2026-012", supplierMap["NCC-VNMILK-02"].Id, adminUser.Id, nowUtc.AddDays(4));
            context.PurchaseOrders.Add(poDraft);
            await context.SaveChangesAsync();
            poDraft.ReplaceItems(new List<PurchaseOrderItem>
            {
                new(poDraft.Id, productMap["SUA-CHUA-VNM-03"].Id, 36, productMap["SUA-CHUA-VNM-03"].CostPrice),
                new(poDraft.Id, productMap["SUA-VNM-ITD-01"].Id, 48, productMap["SUA-VNM-ITD-01"].CostPrice)
            });
            SetCreatedAt(context, poDraft, nowUtc);

            await context.SaveChangesAsync();
        }
        else if (!await context.InventoryBatches.AnyAsync())
        {
            // Trường hợp chạy --seed không có adminUser: vẫn khởi tạo tồn kho ban đầu để POS hoạt động
            foreach (var spec in productSpecs)
            {
                var inv = inventoryMap[spec.Sku];
                if (inv.Quantity == 0)
                {
                    inv.AddStock(spec.FirstBatchQty + spec.SecondBatchQty);
                }
            }
            await context.SaveChangesAsync();
        }

        // -------------------------------------------------------------
        // 7. 50 ĐƠN BÁN HÀNG POS & ONLINE TRẢI ĐỀU 60 NGÀY (KHỚP TỒN KHO FEFO)
        // -------------------------------------------------------------
        if (adminUser != null && !await context.Orders.AnyAsync())
        {
            string onlineCustomerCode = customerMap.ContainsKey("KH-2026-001") ? "KH-2026-001" : "KH-2026-002";

            var orderSpecs = BuildOrderSpecs(onlineCustomerCode);

            foreach (var spec in orderSpecs)
            {
                var orderDate = nowUtc.AddDays(-spec.DaysAgo);
                var customer = customerMap[spec.CustomerCode];
                var defaultAddress = await context.CustomerAddresses
                    .FirstOrDefaultAsync(a => a.CustomerId == customer.Id && a.IsDefault);

                var shippingAddress = spec.IsPos
                    ? "Mua trực tiếp tại quầy Siêu thị mini StockFlow"
                    : defaultAddress != null
                        ? $"{defaultAddress.AddressLine}, {defaultAddress.Ward}, {defaultAddress.District}, {defaultAddress.Province}"
                        : "123 Nguyễn Thị Minh Khai, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh";

                var order = new Order(
                    orderCode: spec.OrderCode,
                    customerId: customer.Id,
                    recipientName: customer.FullName,
                    recipientPhone: customer.PhoneNumber,
                    shippingAddress: shippingAddress);

                decimal rawSubTotal = 0m;
                foreach (var item in spec.Items)
                {
                    var product = productMap[item.Sku];
                    order.AddItem(product.Id, item.Quantity, product.SellingPrice, product.CostPrice);
                    rawSubTotal += item.Quantity * product.SellingPrice;
                }

                decimal discount = spec.ManualDiscount;
                string? appliedCouponCode = null;
                if (!string.IsNullOrWhiteSpace(spec.CouponCode) && couponMap.TryGetValue(spec.CouponCode, out var coupon))
                {
                    discount = coupon.CalculateDiscount(rawSubTotal);
                    appliedCouponCode = coupon.Code;
                    if (spec.Status != OrderStatus.Cancelled)
                    {
                        coupon.IncrementUsage();
                    }
                }

                order.CalculateTotal(spec.ShippingFee, discount, appliedCouponCode);

                if (!string.IsNullOrWhiteSpace(spec.CarrierName) || !string.IsNullOrWhiteSpace(spec.Notes))
                {
                    order.UpdateShippingDetails(
                        spec.CarrierName,
                        spec.TrackingCode,
                        spec.IsPos ? null : orderDate.AddDays(2),
                        spec.Notes);
                }

                // Chuyển trạng thái theo đúng luồng domain
                if (spec.IsPos)
                {
                    order.CompletePosOrder();
                }
                else
                {
                    switch (spec.Status)
                    {
                        case OrderStatus.Pending:
                            break;
                        case OrderStatus.Confirmed:
                            order.Confirm();
                            break;
                        case OrderStatus.Processing:
                            order.Confirm();
                            order.StartProcessing();
                            break;
                        case OrderStatus.Shipped:
                            order.Confirm();
                            order.StartProcessing();
                            order.Ship();
                            break;
                        case OrderStatus.Completed:
                            order.Confirm();
                            order.StartProcessing();
                            order.Ship();
                            order.Complete();
                            break;
                        case OrderStatus.Cancelled:
                            order.Confirm();
                            order.Cancel();
                            break;
                    }
                }

                context.Orders.Add(order);
                SetCreatedAt(context, order, orderDate);
                await context.SaveChangesAsync();

                // Tạo bản ghi thanh toán (Payment)
                var payment = new Payment(order.Id, spec.PaymentMethod, order.TotalAmount);
                var txCode = spec.PaymentMethod switch
                {
                    PaymentMethod.VNPay => $"VNP-{spec.OrderCode}",
                    PaymentMethod.MoMo => $"MOMO-{spec.OrderCode}",
                    PaymentMethod.BankTransfer => $"VCB-{spec.OrderCode}",
                    PaymentMethod.Cash => $"CASH-{spec.OrderCode}",
                    _ => $"COD-{spec.OrderCode}"
                };

                if (spec.Status == OrderStatus.Completed || (spec.Status == OrderStatus.Shipped && spec.PaymentMethod != PaymentMethod.COD))
                {
                    payment.MarkAsPaid(txCode, orderDate.AddMinutes(spec.IsPos ? 1 : 90));
                }
                else if (spec.Status == OrderStatus.Cancelled)
                {
                    payment.MarkAsFailed("Khách hàng yêu cầu hủy đơn trước khi giao");
                }

                context.Payments.Add(payment);
                SetCreatedAt(context, payment, orderDate);

                // Cập nhật tồn kho + Lô hàng FEFO + Lịch sử giao dịch kho
                foreach (var item in spec.Items)
                {
                    var product = productMap[item.Sku];
                    var inv = inventoryMap[item.Sku];

                    if (spec.Status == OrderStatus.Pending)
                    {
                        // Đơn mới tạo Online: giữ chỗ tồn kho (ReservedQuantity)
                        if (inv.AvailableQuantity >= item.Quantity)
                        {
                            inv.ReserveStock(item.Quantity);
                        }
                    }
                    else if (spec.Status == OrderStatus.Cancelled)
                    {
                        // Mô phỏng đơn đã xác nhận trừ kho rồi hủy hoàn tồn
                        if (inv.AvailableQuantity >= item.Quantity)
                        {
                            inv.RemoveStock(item.Quantity);
                            var saleTx = new InventoryTransaction(
                                product.Id, TransactionType.Sale, -item.Quantity, inv.Quantity,
                                adminUser.Id, orderId: order.Id,
                                note: $"Xuất bán đơn {order.OrderCode}");
                            context.InventoryTransactions.Add(saleTx);
                            SetCreatedAt(context, saleTx, orderDate);

                            inv.AddStock(item.Quantity);
                            var restockTx = new InventoryTransaction(
                                product.Id, TransactionType.OrderCancellationRestock, item.Quantity, inv.Quantity,
                                adminUser.Id, orderId: order.Id,
                                note: $"Hoàn tồn kho do hủy đơn {order.OrderCode}");
                            context.InventoryTransactions.Add(restockTx);
                            SetCreatedAt(context, restockTx, orderDate.AddHours(2));
                        }
                    }
                    else
                    {
                        // Xuất kho thực tế theo FEFO (lô hạn gần nhất xuất trước)
                        var remaining = item.Quantity;
                        var activeBatches = batchesBySku[item.Sku]
                            .Where(b => b.Status == BatchStatus.Active && b.AvailableQuantity > 0)
                            .OrderBy(b => b.ExpiryDate ?? DateTime.MaxValue)
                            .ToList();

                        foreach (var batch in activeBatches)
                        {
                            if (remaining == 0) break;
                            var take = Math.Min(batch.AvailableQuantity, remaining);
                            batch.DeductQuantity(take);
                            inv.RemoveStock(take);

                            var saleTx = new InventoryTransaction(
                                product.Id,
                                TransactionType.Sale,
                                -take,
                                inv.Quantity,
                                adminUser.Id,
                                orderId: order.Id,
                                inventoryBatchId: batch.Id,
                                note: spec.IsPos
                                    ? $"Bán lẻ POS {order.OrderCode} (FEFO {batch.BatchNumber})"
                                    : $"Xuất kho đơn Online {order.OrderCode} (FEFO {batch.BatchNumber})");
                            context.InventoryTransactions.Add(saleTx);
                            SetCreatedAt(context, saleTx, orderDate);

                            remaining -= take;
                        }
                    }
                }

                await context.SaveChangesAsync();
            }

            // -------------------------------------------------------------
            // 8. GIAO DỊCH KIỂM KÊ LỆCH (STOCKTAKE ADJUSTMENT IN / OUT)
            // -------------------------------------------------------------
            // Kiểm kê thiếu -2 chai Trà Xanh 0 Độ (vỡ/thất thoát tại quầy)
            var traInv = inventoryMap["DUO-TRA0DO-03"];
            var traBatch = batchesBySku["DUO-TRA0DO-03"].FirstOrDefault(b => b.Status == BatchStatus.Active && b.AvailableQuantity >= 2);
            if (traInv.AvailableQuantity >= 2 && traBatch != null)
            {
                traBatch.DeductQuantity(2);
                traInv.RemoveStock(2);
                var adjOut = new InventoryTransaction(
                    productMap["DUO-TRA0DO-03"].Id,
                    TransactionType.AdjustmentOut,
                    -2,
                    traInv.Quantity,
                    adminUser.Id,
                    inventoryBatchId: traBatch.Id,
                    note: "Kiểm kê định kỳ cuối tháng: thiếu 2 chai (móp nắp không đủ tiêu chuẩn bán)");
                context.InventoryTransactions.Add(adjOut);
                SetCreatedAt(context, adjOut, nowUtc.AddDays(-2));
            }

            // Kiểm kê thừa +1 gói Mì Hảo Hảo
            var miInv = inventoryMap["KHO-HAOHAO-01"];
            var miBatch = batchesBySku["KHO-HAOHAO-01"].FirstOrDefault(b => b.Status == BatchStatus.Active);
            if (miBatch != null)
            {
                miBatch.AddQuantity(1);
                miInv.AddStock(1);
                var adjIn = new InventoryTransaction(
                    productMap["KHO-HAOHAO-01"].Id,
                    TransactionType.AdjustmentIn,
                    1,
                    miInv.Quantity,
                    adminUser.Id,
                    inventoryBatchId: miBatch.Id,
                    note: "Kiểm kê định kỳ cuối tháng: dư 1 gói so với sổ sách");
                context.InventoryTransactions.Add(adjIn);
                SetCreatedAt(context, adjIn, nowUtc.AddDays(-2));
            }

            await context.SaveChangesAsync();
        }
    }

    private static void SetCreatedAt<TId>(AppDbContext context, BaseEntity<TId> entity, DateTime createdAtUtc)
    {
        context.Entry(entity).Property(nameof(BaseEntity<TId>.CreatedAt)).CurrentValue = createdAtUtc;
    }

    private static List<OrderSeedSpec> BuildOrderSpecs(string primaryCustomerCode)
    {
        // 50 đơn hàng (35 POS + 15 Online) rải đều trong 55 ngày gần nhất
        // Tổng SL bán đã cân đối để:
        // - RAU-NAMDUI-04: nhập 10, bán 10 -> Tồn = 0 (Out of stock)
        // - RAU-XALACH-02: nhập 24, bán 17 -> Tồn = 7 <= Min 12 (Low stock)
        // - SUA-CHUA-VNM-03: nhập 26, bán 18 -> Tồn = 8 <= Min 12 (Low stock)
        // - DUO-CAPHEG7-05: nhập 18, bán 13 -> Tồn = 5 <= Min 8 (Low stock)
        // - GVI-SIMPLY-02: nhập 18, bán 11 -> Tồn = 7 <= Min 10 (Low stock)
        // - BAN-LAYS-03: nhập 26, bán 15 -> Tồn = 11 <= Min 15 (Low stock)
        return
        [
            // --- TUẦN 1 (55 -> 48 ngày trước) ---
            new("POS-2026-001", "KH-RETAIL", true, 55, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng - Mua tại quầy",
                [new("KHO-HAOHAO-01", 6), new("DUO-LAVIE-01", 4), new("SUA-VNM-ITD-01", 2)]),
            new("POS-2026-002", "KH-2026-002", true, 54, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 5000m, null, null, "Ca sáng - Chị Mai mua đồ gia đình",
                [new("KHO-GAOST25-03", 1), new("GVI-NAMNGU-01", 1), new("GVI-SIMPLY-02", 1)]),
            new("ORD-2026-001", primaryCustomerCode, false, 53, OrderStatus.Completed, PaymentMethod.BankTransfer, 20000m, "CHAO2026", 0m, "Giao Hàng Nhanh", "GHN20260001", "Giao giờ hành chính",
                [new("SUA-TH-KDG-02", 2), new("BAN-CHOCOPIE-01", 2), new("DUO-CAPHEG7-05", 1)]),
            new("POS-2026-003", "KH-RETAIL", true, 52, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều - Khách vãng lai",
                [new("DUO-COCA-02", 4), new("BAN-LAYS-03", 2), new("KHO-XXVISSAN-04", 2)]),
            new("POS-2026-004", "KH-2026-003", true, 50, OrderStatus.Completed, PaymentMethod.MoMo, 0m, null, 0m, null, null, "Ca chiều - Anh Tuấn thanh toán MoMo",
                [new("DUO-REDBULL-04", 4), new("KHO-OMACHI-02", 5), new("SUA-ONGTHO-04", 2)]),
            new("POS-2026-005", "KH-2026-004", true, 48, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 10000m, null, null, "Ca sáng - Combo sữa & bánh",
                [new("SUA-VNM-ITD-01", 3), new("SUA-CHUA-VNM-03", 2), new("BAN-OREO-02", 2)]),

            // --- TUẦN 2 (47 -> 40 ngày trước) ---
            new("ORD-2026-002", "KH-2026-005", false, 47, OrderStatus.Completed, PaymentMethod.COD, 25000m, null, 0m, "GHTK", "GHTK20260002", "Gọi trước khi giao",
                [new("KHO-GAOST25-03", 1), new("GVI-KNORR-04", 2), new("GVI-DUONGBH-05", 2)]),
            new("POS-2026-006", "KH-RETAIL", true, 46, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng - Khách khu dân cư",
                [new("DUO-TRA0DO-03", 4), new("BAN-MILO-05", 2), new("KHO-HAOHAO-01", 5)]),
            new("POS-2026-007", "KH-2026-006", true, 45, OrderStatus.Completed, PaymentMethod.BankTransfer, 0m, null, 0m, null, null, "Ca chiều - Chị Hằng chuyển khoản QR",
                [new("KHO-YENMACH-05", 2), new("SUA-TH-KDG-02", 2), new("BAN-HATDIEU-04", 1)]),
            new("POS-2026-008", "KH-RETAIL", true, 44, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều - Mua nhanh nước giải khát",
                [new("DUO-LAVIE-01", 6), new("DUO-COCA-02", 3), new("BAN-LAYS-03", 1)]),
            new("ORD-2026-003", "KH-2026-002", false, 42, OrderStatus.Completed, PaymentMethod.VNPay, 20000m, "GIAM20K", 0m, "Giao Hàng Nhanh", "GHN20260003", "Giao sảnh chung cư",
                [new("GVI-SIMPLY-02", 2), new("GVI-MAGGI-03", 2), new("GVI-NAMNGU-01", 2)]),
            new("POS-2026-009", "KH-2026-003", true, 40, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 5000m, null, null, "Ca sáng - Khách quen",
                [new("DUO-CAPHEG7-05", 2), new("SUA-ONGTHO-04", 2), new("BAN-OREO-02", 2)]),

            // --- TUẦN 3 (39 -> 32 ngày trước) ---
            new("POS-2026-010", "KH-RETAIL", true, 39, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("KHO-OMACHI-02", 6), new("KHO-XXVISSAN-04", 3), new("DUO-TRA0DO-03", 2)]),
            new("POS-2026-011", "KH-2026-004", true, 37, OrderStatus.Completed, PaymentMethod.MoMo, 0m, null, 0m, null, null, "Ca chiều - Chị Thảo",
                [new("SUA-PHOMAI-05", 2), new("SUA-CHUA-VNM-03", 3), new("BAN-MILO-05", 2)]),
            new("ORD-2026-004", primaryCustomerCode, false, 36, OrderStatus.Completed, PaymentMethod.VNPay, 20000m, "SIEUTHI15", 0m, "AhaMove", "AHA20260004", "Giao nhanh 2h",
                [new("KHO-GAOST25-03", 2), new("BAN-CHOCOPIE-01", 2), new("BAN-HATDIEU-04", 1)]),
            new("POS-2026-012", "KH-RETAIL", true, 35, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("DUO-LAVIE-01", 10), new("DUO-REDBULL-04", 3), new("KHO-HAOHAO-01", 8)]),
            new("POS-2026-013", "KH-2026-005", true, 33, OrderStatus.Completed, PaymentMethod.BankTransfer, 0m, null, 10000m, null, null, "Ca chiều - Mua đồ bếp",
                [new("GVI-SIMPLY-02", 2), new("GVI-KNORR-04", 2), new("GVI-DUONGBH-05", 3)]),
            new("POS-2026-014", "KH-RETAIL", true, 32, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều",
                [new("BAN-LAYS-03", 2), new("DUO-COCA-02", 4), new("SUA-VNM-ITD-01", 2)]),

            // --- TUẦN 4 (31 -> 24 ngày trước) ---
            new("ORD-2026-005", "KH-2026-006", false, 31, OrderStatus.Completed, PaymentMethod.MoMo, 15000m, "CHAO2026", 0m, "GHTK", "GHTK20260005", "Để tại bảo vệ",
                [new("SUA-TH-KDG-02", 3), new("KHO-YENMACH-05", 2), new("SUA-PHOMAI-05", 1)]),
            new("POS-2026-015", "KH-2026-002", true, 30, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 0m, null, null, "Ca sáng - Chị Mai mua tuần mới",
                [new("SUA-VNM-ITD-01", 3), new("SUA-CHUA-VNM-03", 2), new("BAN-MILO-05", 3)]),
            new("POS-2026-016", "KH-RETAIL", true, 29, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("KHO-HAOHAO-01", 10), new("KHO-XXVISSAN-04", 2), new("DUO-TRA0DO-03", 3)]),
            new("POS-2026-017", "KH-2026-003", true, 28, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 5000m, null, null, "Ca chiều - Mua cà phê văn phòng",
                [new("DUO-CAPHEG7-05", 2), new("BAN-CHOCOPIE-01", 2), new("DUO-LAVIE-01", 8)]),
            new("ORD-2026-006", "KH-2026-004", false, 26, OrderStatus.Cancelled, PaymentMethod.COD, 20000m, null, 0m, "GHTK", "GHTK20260006", "Khách báo bận đi công tác nên hủy đơn",
                [new("GVI-NAMNGU-01", 2), new("GVI-MAGGI-03", 2)]),
            new("POS-2026-018", "KH-RETAIL", true, 25, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều",
                [new("DUO-COCA-02", 6), new("BAN-OREO-02", 3), new("BAN-LAYS-03", 2)]),
            new("POS-2026-019", "KH-2026-005", true, 24, OrderStatus.Completed, PaymentMethod.BankTransfer, 0m, null, 0m, null, null, "Ca sáng",
                [new("KHO-GAOST25-03", 1), new("GVI-SIMPLY-02", 1), new("GVI-NAMNGU-01", 2)]),

            // --- TUẦN 5 (23 -> 16 ngày trước) ---
            new("POS-2026-020", "KH-RETAIL", true, 23, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("DUO-REDBULL-04", 5), new("KHO-OMACHI-02", 4), new("SUA-ONGTHO-04", 2)]),
            new("ORD-2026-007", primaryCustomerCode, false, 22, OrderStatus.Completed, PaymentMethod.VNPay, 20000m, "GIAM20K", 0m, "AhaMove", "AHA20260007", "Giao cuối tuần",
                [new("SUA-VNM-ITD-01", 4), new("SUA-TH-KDG-02", 2), new("BAN-HATDIEU-04", 2)]),
            new("POS-2026-021", "KH-2026-006", true, 21, OrderStatus.Completed, PaymentMethod.MoMo, 0m, null, 0m, null, null, "Ca chiều",
                [new("BAN-CHOCOPIE-01", 2), new("BAN-OREO-02", 2), new("SUA-CHUA-VNM-03", 2)]),
            new("POS-2026-022", "KH-RETAIL", true, 20, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("DUO-LAVIE-01", 12), new("DUO-TRA0DO-03", 4), new("KHO-XXVISSAN-04", 3)]),
            new("POS-2026-023", "KH-2026-002", true, 19, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 10000m, null, null, "Ca chiều - Chị Mai mua gia vị",
                [new("GVI-SIMPLY-02", 2), new("GVI-MAGGI-03", 2), new("GVI-KNORR-04", 2), new("GVI-DUONGBH-05", 2)]),
            new("ORD-2026-008", "KH-2026-003", false, 17, OrderStatus.Completed, PaymentMethod.BankTransfer, 25000m, "CHAO2026", 0m, "Giao Hàng Nhanh", "GHN20260008", "Giao văn phòng Q.3",
                [new("DUO-CAPHEG7-05", 3), new("KHO-YENMACH-05", 2), new("BAN-MILO-05", 3)]),
            new("POS-2026-024", "KH-RETAIL", true, 16, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều",
                [new("KHO-HAOHAO-01", 10), new("BAN-LAYS-03", 2), new("DUO-COCA-02", 4)]),

            // --- TUẦN 6 (15 -> 8 ngày trước) ---
            new("POS-2026-025", "KH-2026-004", true, 15, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 0m, null, null, "Ca sáng",
                [new("SUA-VNM-ITD-01", 3), new("SUA-PHOMAI-05", 2), new("SUA-CHUA-VNM-03", 3)]),
            new("POS-2026-026", "KH-RETAIL", true, 14, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("DUO-LAVIE-01", 8), new("DUO-REDBULL-04", 4), new("KHO-OMACHI-02", 5)]),
            new("ORD-2026-009", "KH-2026-005", false, 13, OrderStatus.Completed, PaymentMethod.COD, 20000m, null, 0m, "GHTK", "GHTK20260009", "Thu hộ tiền mặt",
                [new("KHO-GAOST25-03", 1), new("GVI-NAMNGU-01", 2), new("GVI-DUONGBH-05", 3)]),
            new("POS-2026-027", "KH-2026-006", true, 12, OrderStatus.Completed, PaymentMethod.MoMo, 0m, null, 5000m, null, null, "Ca chiều",
                [new("BAN-HATDIEU-04", 2), new("BAN-CHOCOPIE-01", 2), new("DUO-CAPHEG7-05", 2)]),
            new("POS-2026-028", "KH-RETAIL", true, 10, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng",
                [new("KHO-XXVISSAN-04", 4), new("DUO-TRA0DO-03", 4), new("BAN-LAYS-03", 2)]),
            new("POS-2026-029", "KH-2026-002", true, 9, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 0m, null, null, "Ca chiều",
                [new("SUA-TH-KDG-02", 3), new("SUA-ONGTHO-04", 2), new("BAN-MILO-05", 3)]),
            new("POS-2026-030", "KH-RETAIL", true, 8, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều",
                [new("KHO-HAOHAO-01", 12), new("DUO-COCA-02", 6), new("BAN-OREO-02", 3)]),

            // --- TUẦN 7 & HIỆN TẠI (7 ngày gần nhất — có Rau củ tươi, Low stock, Out of stock, đơn đang giao & chờ duyệt) ---
            new("POS-2026-031", "KH-2026-003", true, 3, OrderStatus.Completed, PaymentMethod.VNPay, 0m, null, 5000m, null, null, "Ca sáng - Mua rau củ & sữa tươi mới nhập",
                [new("RAU-CACHUA-01", 4), new("RAU-XALACH-02", 5), new("RAU-NAMDUI-04", 4), new("TRAI-CAMSANH-05", 5)]),
            new("ORD-2026-010", primaryCustomerCode, false, 3, OrderStatus.Completed, PaymentMethod.VNPay, 15000m, "CHAO2026", 0m, "AhaMove", "AHA20260010", "Giao hàng tươi sống buổi sáng",
                [new("RAU-CACHUA-01", 3), new("RAU-CAROT-03", 4), new("RAU-NAMDUI-04", 3), new("SUA-CHUA-VNM-03", 3)]),
            new("POS-2026-032", "KH-RETAIL", true, 2, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca sáng - Mua đồ ăn sáng & rau",
                [new("RAU-XALACH-02", 6), new("RAU-NAMDUI-04", 3), new("KHO-XXVISSAN-04", 3), new("BAN-LAYS-03", 2)]), // RAU-NAMDUI-04 bán hết 4+3+3=10 -> Tồn = 0!
            new("POS-2026-033", "KH-2026-004", true, 2, OrderStatus.Completed, PaymentMethod.MoMo, 0m, null, 0m, null, null, "Ca chiều",
                [new("TRAI-CAMSANH-05", 6), new("RAU-CAROT-03", 5), new("GVI-SIMPLY-02", 2), new("DUO-CAPHEG7-05", 2)]),
            new("ORD-2026-011", "KH-2026-002", false, 2, OrderStatus.Shipped, PaymentMethod.COD, 20000m, null, 0m, "Giao Hàng Nhanh", "GHN20260011", "Đang giao trong ngày",
                [new("SUA-VNM-ITD-01", 4), new("SUA-CHUA-VNM-03", 3), new("BAN-MILO-05", 2)]),
            new("ORD-2026-012", "KH-2026-006", false, 1, OrderStatus.Shipped, PaymentMethod.VNPay, 20000m, "GIAM20K", 0m, "AhaMove", "AHA20260012", "Đã thanh toán VNPay, tài xế đang giao",
                [new("KHO-GAOST25-03", 1), new("GVI-SIMPLY-02", 1), new("RAU-XALACH-02", 3)]),
            new("POS-2026-034", "KH-RETAIL", true, 1, OrderStatus.Completed, PaymentMethod.Cash, 0m, null, 0m, null, null, "Ca chiều",
                [new("RAU-CACHUA-01", 4), new("RAU-XALACH-02", 3), new("DUO-LAVIE-01", 10), new("BAN-LAYS-03", 2)]),
            new("POS-2026-035", "KH-2026-005", true, 0, OrderStatus.Completed, PaymentMethod.BankTransfer, 0m, null, 10000m, null, null, "Ca sáng hôm nay - VietQR",
                [new("TRAI-CAMSANH-05", 4), new("SUA-TH-KDG-02", 2), new("DUO-CAPHEG7-05", 1), new("BAN-HATDIEU-04", 1)]),
            new("ORD-2026-013", "KH-2026-003", false, 0, OrderStatus.Processing, PaymentMethod.BankTransfer, 15000m, null, 0m, null, null, "Đang đóng gói tại cửa hàng",
                [new("KHO-OMACHI-02", 6), new("KHO-HAOHAO-01", 10), new("GVI-KNORR-04", 2)]),
            new("ORD-2026-014", primaryCustomerCode, false, 0, OrderStatus.Pending, PaymentMethod.COD, 20000m, null, 0m, null, null, "Đơn mới đặt chờ nhân viên xác nhận",
                [new("RAU-CACHUA-01", 2), new("SUA-VNM-ITD-01", 2), new("BAN-CHOCOPIE-01", 1)]),
            new("ORD-2026-015", "KH-2026-004", false, 0, OrderStatus.Pending, PaymentMethod.VNPay, 15000m, "CHAO2026", 0m, null, null, "Chờ xác nhận & giữ chỗ tồn kho",
                [new("KHO-YENMACH-05", 2), new("SUA-PHOMAI-05", 2), new("BAN-OREO-02", 2)])
        ];
    }
}
