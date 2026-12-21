using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StockFlow.Domain.Entities;
using StockFlow.Domain.Enums;
using StockFlow.Infrastructure.Identity;

namespace StockFlow.Infrastructure.Persistence.Seed;

public static class ProductSeeder
{
    private record ProductSeedItem(
        string Sku,
        string Name,
        string CategoryName,
        string Unit,
        decimal CostPrice,
        decimal SellingPrice,
        string ImageUrl,
        string Barcode,
        string Description,
        int InitialStock = 50,
        int MinimumStock = 10);

    public static async Task SeedProductsAsync(
        AppDbContext context,
        string? adminPassword = null,
        string? customerPassword = null,
        string adminEmail = "admin@stockflow.vn",
        string customerEmail = "khachhang@stockflow.vn")
    {
        // -------------------------------------------------------------
        // 0. KHỞI TẠO TÀI KHOẢN ADMIN VÀ KHÁCH HÀNG MẪU (NẾU CHƯA CÓ & CÓ MẬT KHẨU TỪ CẤU HÌNH)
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

        var customerUser = await context.Users.FirstOrDefaultAsync(u => u.Email == customerEmail);
        if (customerUser == null && !string.IsNullOrWhiteSpace(customerPassword))
        {
            customerUser = new User
            {
                Id = Guid.NewGuid(),
                UserName = customerEmail,
                NormalizedUserName = customerEmail.ToUpperInvariant(),
                Email = customerEmail,
                NormalizedEmail = customerEmail.ToUpperInvariant(),
                EmailConfirmed = true,
                FullName = "Nguyễn Văn An",
                PhoneNumber = "0901234567",
                SecurityStamp = Guid.NewGuid().ToString("D"),
                ConcurrencyStamp = Guid.NewGuid().ToString("D")
            };
            var hasher = new PasswordHasher<User>();
            customerUser.PasswordHash = hasher.HashPassword(customerUser, customerPassword);
            context.Users.Add(customerUser);
            await context.SaveChangesAsync();

            var customerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Customer");
            if (customerRole != null)
            {
                context.UserRoles.Add(new UserRole { UserId = customerUser.Id, RoleId = customerRole.Id });
                await context.SaveChangesAsync();
            }
        }

        var customer = await context.Customers.FirstOrDefaultAsync(c => c.Email == customerEmail);
        if (customer == null && customerUser != null)
        {
            customer = new Customer(customerUser.Id, "KH-2026-001", "Nguyễn Văn An", customerEmail, "0901234567");
            context.Customers.Add(customer);
            await context.SaveChangesAsync();

            var address = new CustomerAddress(
                customer.Id,
                "Nguyễn Văn An",
                "0901234567",
                "123 Nguyễn Thị Minh Khai",
                "Phường Bến Thành",
                "Quận 1",
                "TP. Hồ Chí Minh",
                isDefault: true);
            context.CustomerAddresses.Add(address);
            await context.SaveChangesAsync();
        }

        // -------------------------------------------------------------
        // 1. DANH SÁCH 6 NHÓM NGÀNH HÀNG NÔNG SẢN CỐT LÕI
        // -------------------------------------------------------------
        var categoriesData = new Dictionary<string, string>
        {
            ["Rau củ hữu cơ & Nấm tươi"] = "Rau củ và nấm sạch đạt tiêu chuẩn VietGAP từ các nhà vườn Đà Lạt, Mộc Châu",
            ["Trái cây đặc sản 3 miền"] = "Trái cây tươi và sấy dẻo đặc sản từ các vùng miền Việt Nam",
            ["Gia vị & Thảo mộc truyền thống"] = "Gia vị phơi sấy tự nhiên, lưu giữ trọn vẹn hương vị truyền thống",
            ["Hạt dinh dưỡng & Quả sấy mộc"] = "Hạt nguyên vị giàu dinh dưỡng, sấy mộc không chất bảo quản",
            ["Gạo sạch & Ngũ cốc đậu hạt"] = "Các giống lúa, đậu hạt thuần chủng tốt cho sức khỏe",
            ["Gia vị bếp & Thực phẩm đóng chai"] = "Nước mắm truyền thống, mật ong, dầu mè nguyên chất cho căn bếp"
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
        // 2. DANH SÁCH 36 SẢN PHẨM THỰC TẾ CHUẨN HÓA
        // -------------------------------------------------------------
        var seedProducts = new List<ProductSeedItem>
        {
            // Nhóm 1: Rau củ hữu cơ & Nấm tươi
            new("RAU-CACHUA-01", "Cà chua beef Đà Lạt VietGAP", "Rau củ hữu cơ & Nấm tươi", "Kg", 22000m, 32000m,
                "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=500&q=80", "8935001000018",
                "Cà chua beef quả to dày cùi, ngọt thanh tự nhiên, trồng theo tiêu chuẩn VietGAP tại Đơn Dương, Lâm Đồng.", 60, 10),

            new("RAU-XALACH-02", "Xà lách Lolo xanh thủy canh", "Rau củ hữu cơ & Nấm tươi", "Túi 500g", 18000m, 26000m,
                "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=500&q=80", "8935001000025",
                "Xà lách Lolo xanh giòn ngọt, trồng thủy canh trong nhà kính công nghệ cao, rửa sạch ăn ngay.", 4, 15), // Tạo mức tồn < MinimumStock để kích hoạt Low Stock Alert!

            new("RAU-CAROT-03", "Cà rốt hữu cơ Đà Lạt", "Rau củ hữu cơ & Nấm tươi", "Kg", 20000m, 28000m,
                "https://images.unsplash.com/photo-1598170845058-32b9d6a5c317?w=500&q=80", "8935001000032",
                "Cà rốt củ vừa, màu cam tươi đậm giàu beta-carotene, thích hợp ép nước hoặc nấu canh gia đình.", 70, 10),

            new("RAU-SUPLOR-04", "Súp lơ xanh baby Đà Lạt", "Rau củ hữu cơ & Nấm tươi", "Kg", 35000m, 48000m,
                "https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?w=500&q=80", "8935001000049",
                "Bông cải xanh baby bông khép chặt, xanh non tươi mới hái sáng sớm, dồi dào chất xơ và vitamin C.", 40, 10),

            new("RAU-KHOAITAY-05", "Khoai tây vàng Mộc Châu", "Rau củ hữu cơ & Nấm tươi", "Kg", 22000m, 30000m,
                "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=500&q=80", "8935001000056",
                "Khoai tây ruột vàng bở dẻo, ngọt bùi tự nhiên từ vùng cao Mộc Châu, không chất kích thích.", 80, 10),

            new("RAU-NAM-06", "Nấm đùi gà tươi hữu cơ", "Rau củ hữu cơ & Nấm tươi", "Khay 250g", 25000m, 35000m,
                "https://images.unsplash.com/photo-1504470695779-7530c49db67a?w=500&q=80", "8935001000063",
                "Nấm đùi gà thân mập giòn ngọt, giàu protein thực vật và acid amin, phù hợp món xào hoặc lẩu nấm.", 2, 10), // Tạo mức tồn < MinimumStock để kích hoạt Low Stock Alert!

            // Nhóm 2: Trái cây đặc sản 3 miền
            new("TRAI-NHO-01", "Nho xanh Ninh Thuận sấy dẻo", "Trái cây đặc sản 3 miền", "Hộp 500g", 95000m, 135000m,
                "https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?w=500&q=80", "8935002000017",
                "Nho xanh Phan Rang sấy dẻo tự nhiên không tẩm đường, vị chua ngọt hài hòa thanh khiết.", 55, 10),

            new("TRAI-CAMSANH-02", "Cam sành Hàm Yên mọng nước", "Trái cây đặc sản 3 miền", "Kg", 22000m, 32000m,
                "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=500&q=80", "8935002000024",
                "Cam sành vỏ the mỏng, tép cam vàng đậm mọng nước, vị ngọt dịu thanh mát giải nhiệt hoàn hảo.", 90, 10),

            new("TRAI-XOAI-03", "Xoài cát Hòa Lộc chín cây", "Trái cây đặc sản 3 miền", "Kg", 55000m, 75000m,
                "https://images.unsplash.com/photo-1553279768-865429fa0078?w=500&q=80", "8935002000031",
                "Xoài cát Hòa Lộc Tiền Giang trái thon dài, thịt xoài vàng tươi mịn màng thơm ngát nức tiếng.", 45, 10),

            new("TRAI-THANHLONG-04", "Thanh long ruột đỏ Bình Thuận", "Trái cây đặc sản 3 miền", "Kg", 25000m, 36000m,
                "https://images.unsplash.com/photo-1527325678964-54921661f888?w=500&q=80", "8935002000048",
                "Thanh long ruột đỏ ngọt đậm đà, giàu anthocyanin chống oxy hóa, thu hoạch từ nhà vườn Chợ Gạo.", 65, 10),

            new("TRAI-BUOI-05", "Bưởi da xanh Bến Tre loại 1", "Trái cây đặc sản 3 miền", "Quả 1.4kg", 60000m, 85000m,
                "https://images.unsplash.com/photo-1577234286642-fc512a5f8f11?w=500&q=80", "8935002000055",
                "Bưởi da xanh tép hồng mọng, tróc vỏ dễ bóc, vị ngọt thanh không the đắng, bảo quản tươi lâu.", 50, 10),

            new("TRAI-CHUOI-06", "Chuối ngự Đại Hoàng sấy dẻo", "Trái cây đặc sản 3 miền", "Túi 300g", 38000m, 52000m,
                "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=500&q=80", "8935002000062",
                "Chuối ngự tiến vua quả nhỏ tròn, sấy dẻo giữ nguyên mật chuối thơm nức, dẻo dai tự nhiên.", 75, 10),

            // Nhóm 3: Gia vị & Thảo mộc truyền thống
            new("GIAVI-TIEU-01", "Tiêu đen hữu cơ Phú Quốc", "Gia vị & Thảo mộc truyền thống", "Hũ 200g", 60000m, 85000m,
                "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&q=80", "8935003000016",
                "Hạt tiêu đen đảo ngọc Phú Quốc hạt mẩy đều, cay nồng đậm đà đặc trưng, xay nhuyễn tiện lợi.", 60, 10),

            new("GIAVI-QUE-02", "Quế thanh cạo vỏ Yên Bái", "Gia vị & Thảo mộc truyền thống", "Gói 250g", 45000m, 65000m,
                "https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=500&q=80", "8935003000023",
                "Quế ống sấy khô tự nhiên hàm lượng tinh dầu cao, thơm ấm ngọt ngào cho các món hầm và trà thảo mộc.", 50, 10),

            new("GIAVI-HOAHOI-03", "Hoa hồi Lạng Sơn cánh đều", "Gia vị & Thảo mộc truyền thống", "Gói 200g", 50000m, 72000m,
                "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=500&q=80", "8935003000030",
                "Đại hồi sao khô nguyên cánh đẹp mắt, hương thơm cay ngọt nồng ấm không thể thiếu cho nồi nước phở.", 40, 10),

            new("GIAVI-NGHE-04", "Tinh bột nghệ đỏ Hưng Yên", "Gia vị & Thảo mộc truyền thống", "Hũ 500g", 120000m, 175000m,
                "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&q=80", "8935003000047",
                "Tinh bột nghệ nếp đỏ lọc bỏ dầu nóng, hàm lượng curcumin cao gấp 3 lần nghệ vàng thông thường.", 35, 10),

            new("GIAVI-GUNG-05", "Gừng sẻ cay đồi Mộc Châu sấy khô", "Gia vị & Thảo mộc truyền thống", "Gói 200g", 30000m, 45000m,
                "https://images.unsplash.com/photo-1615485290161-267f53f930e4?w=500&q=80", "8935003000054",
                "Gừng ta củ nhỏ gân nhiều, vị cay sâu ấm bụng, sấy mộc dùng pha trà hoặc gia vị nấu nướng.", 65, 10),

            new("GIAVI-OT-06", "Ớt bột khô xứ Huế cay nồng", "Gia vị & Thảo mộc truyền thống", "Hũ 200g", 28000m, 40000m,
                "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=500&q=80", "8935003000061",
                "Ớt chỉ thiên phơi nắng tự nhiên xay mộc, màu đỏ tự nhiên không phẩm màu, cay nồng chuẩn vị bún bò.", 70, 10),

            // Nhóm 4: Hạt dinh dưỡng & Quả sấy mộc
            new("HAT-DIEU-01", "Hạt điều lụa rang muối Bình Phước", "Hạt dinh dưỡng & Quả sấy mộc", "Hộp 500g", 110000m, 155000m,
                "https://images.unsplash.com/photo-1509912760195-4f5a2b00f576?w=500&q=80", "8935004000015",
                "Hạt điều chuẩn size W240 hạt to bùi ngậy, rang củi thủ công giữ trọn lớp vỏ lụa giòn tan.", 80, 10),

            new("HAT-MACCA-02", "Hạt macca nứt vỏ Đắk Lắk", "Hạt dinh dưỡng & Quả sấy mộc", "Hộp 500g", 130000m, 185000m,
                "https://images.unsplash.com/photo-1543208541-0961a29a7c36?w=500&q=80", "8935004000022",
                "Macca Tây Nguyên vỏ mỏng dễ tách, nhân hạt béo thơm kem sữa, giàu Omega 3-6-9 tốt cho tim mạch.", 60, 10),

            new("HAT-SEN-03", "Hạt sen khô Huế sấy mộc", "Hạt dinh dưỡng & Quả sấy mộc", "Túi 500g", 115000m, 160000m,
                "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&q=80", "8935004000039",
                "Hạt sen hồ Tịnh Tâm bở tơi ngọt bùi, không sượng, dùng nấu chè sâm hoặc hầm canh bổ dưỡng.", 45, 10),

            new("HAT-BIDAO-04", "Hạt bí xanh Ấn Độ tách vỏ", "Hạt dinh dưỡng & Quả sấy mộc", "Hũ 500g", 90000m, 125000m,
                "https://images.unsplash.com/photo-1514733670139-4d87a1941d55?w=500&q=80", "8935004000046",
                "Hạt bí xanh nguyên vị sấy mộc, giàu magie và kẽm, món ăn vặt lành mạnh cho cả gia đình.", 55, 10),

            new("HAT-HẠNHDAN-05", "Hạnh nhân rang bơ nguyên vỏ", "Hạt dinh dưỡng & Quả sấy mộc", "Hộp 500g", 105000m, 145000m,
                "https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=500&q=80", "8935004000053",
                "Hạnh nhân nhập khẩu rang bơ thơm phức, vỏ mỏng giòn rụm dễ tách ăn liền.", 65, 10),

            new("HAT-QUAO-06", "Quả óc chó nếp Tây Bắc nứt vỏ", "Hạt dinh dưỡng & Quả sấy mộc", "Hộp 500g", 95000m, 135000m,
                "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&q=80", "8935004000060",
                "Quả óc chó rừng Điện Biên quả đều vỏ mỏng, giàu axit béo lành mạnh, rất tốt cho mẹ bầu và trẻ nhỏ.", 50, 10),

            // Nhóm 5: Gạo sạch & Ngũ cốc đậu hạt
            new("GAO-ST25-01", "Gạo Ông Cua ST25 thượng hạng", "Gạo sạch & Ngũ cốc đậu hạt", "Túi 5kg", 180000m, 235000m,
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80", "8935005000014",
                "Gạo ngon nhất thế giới ST25 hạt dài trong, cơm mềm dẻo dai thoang thoảng mùi lá dứa tự nhiên.", 90, 10),

            new("GAO-LUT-02", "Gạo lứt huyết rồng Điện Biên", "Gạo sạch & Ngũ cốc đậu hạt", "Túi 2kg", 55000m, 78000m,
                "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=500&q=80", "8935005000021",
                "Gạo lứt đỏ giàu chất xơ và vitamin nhóm B, hạt gạo nguyên cám hỗ trợ ăn kiêng giảm đường huyết.", 70, 10),

            new("GAO-NEP-03", "Nếp cái hoa vàng Kinh Môn", "Gạo sạch & Ngũ cốc đậu hạt", "Túi 2kg", 52000m, 72000m,
                "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&q=80", "8935005000038",
                "Nếp cái hoa vàng hạt tròn mẩy, đồ xôi dẻo quánh thơm nức mũi, chuẩn vị tết cổ truyền.", 60, 10),

            new("GAO-DAUXANH-04", "Đậu xanh lòng tằm quê sạch", "Gạo sạch & Ngũ cốc đậu hạt", "Túi 1kg", 45000m, 62000m,
                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&q=80", "8935005000045",
                "Đậu xanh lòng tằm hạt nhỏ ruột xanh biếc, bở mịn thanh mát dùng nấu chè hoặc làm giá đỗ sạch.", 85, 10),

            new("GAO-DAUDO-05", "Đậu đỏ mắt cua thuần chủng", "Gạo sạch & Ngũ cốc đậu hạt", "Túi 1kg", 48000m, 65000m,
                "https://images.unsplash.com/photo-1551462147-ff29053bfc14?w=500&q=80", "8935005000052",
                "Đậu đỏ hạt nhỏ mắt cua giàu protein và sắt, hạt bở thơm không sượng, rất hợp nấu chè đậu đỏ.", 75, 10),

            new("GAO-YENMACH-06", "Yến mạch cán dẹt nguyên cám", "Gạo sạch & Ngũ cốc đậu hạt", "Hộp 1kg", 65000m, 90000m,
                "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&q=80", "8935005000069",
                "Yến mạch cán vỡ giàu beta-glucan tốt cho tim mạch, bữa sáng nhanh gọn tiện lợi giàu năng lượng.", 80, 10),

            // Nhóm 6: Gia vị bếp & Thực phẩm đóng chai
            new("BEP-NUOCMAM-01", "Nước mắm truyền thống Khải Hoàn 40 độ đạm", "Gia vị bếp & Thực phẩm đóng chai", "Chai 520ml", 85000m, 115000m,
                "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80", "8935006000013",
                "Nước mắm cá cơm ủ chượp thùng gỗ bời lời tại Phú Quốc, màu cánh gián đậm đà hậu ngọt béo tự nhiên.", 60, 10),

            new("BEP-MATONG-02", "Mật ong hoa nhãn Hưng Yên nguyên chất", "Gia vị bếp & Thực phẩm đóng chai", "Chai 500ml", 95000m, 140000m,
                "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=500&q=80", "8935006000020",
                "Mật ong quay cầu hoa nhãn thơm lừng nức tiếng, màu vàng óng sánh mịn đặc quánh tự nhiên.", 70, 10),

            new("BEP-DAUME-03", "Dầu mè đen ép nguội thủ công", "Gia vị bếp & Thực phẩm đóng chai", "Chai 300ml", 68000m, 95000m,
                "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&q=80", "8935006000037",
                "Dầu mè đen nguyên chất ép lạnh thủy lực, không phụ gia, thơm béo bổ dưỡng cho món trộn và ướp.", 55, 10),

            new("BEP-GIAMTAO-04", "Giấm táo mèo Yên Bái lên men mộc", "Gia vị bếp & Thực phẩm đóng chai", "Chai 500ml", 35000m, 50000m,
                "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&q=80", "8935006000044",
                "Giấm táo mèo rừng tự nhiên ủ men tự nhiên, vị chua thanh dịu ngọt nhẹ tốt cho tiêu hóa và vóc dáng.", 65, 10),

            new("BEP-MUOIHONG-05", "Muối hồng Himalaya hạt mịn", "Gia vị bếp & Thực phẩm đóng chai", "Hũ 500g", 30000m, 45000m,
                "https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=500&q=80", "8935006000051",
                "Muối khoáng hồng tự nhiên khai thác từ mỏ đá muối cổ đại, dồi dào 84 khoáng chất vi lượng thiết yếu.", 75, 10),

            new("BEP-DUONGPHEN-06", "Đường phèn Quảng Ngãi kết tinh", "Gia vị bếp & Thực phẩm đóng chai", "Gói 1kg", 32000m, 46000m,
                "https://images.unsplash.com/photo-1581441363689-1f3c3c414635?w=500&q=80", "8935006000068",
                "Đường phèn kết tinh thủ công từ mật mía tự nhiên, vị ngọt thanh tao mát lành cho các món chè sâm.", 90, 10)
        };

        var productMap = new Dictionary<string, Product>();

        // -------------------------------------------------------------
        // 3. NẠP SẢN PHẨM VÀ KHỞI TẠO TỒN KHO
        // -------------------------------------------------------------
        foreach (var item in seedProducts)
        {
            var existingProduct = await context.Products.FirstOrDefaultAsync(p => p.SKU == item.Sku);
            if (existingProduct == null)
            {
                var categoryId = categoryMap[item.CategoryName];
                var product = new Product(
                    sku: item.Sku,
                    name: item.Name,
                    sellingPrice: item.SellingPrice,
                    costPrice: item.CostPrice,
                    categoryId: categoryId,
                    description: item.Description,
                    imageUrl: item.ImageUrl,
                    unit: item.Unit,
                    barcode: item.Barcode
                );

                context.Products.Add(product);
                await context.SaveChangesAsync();
                productMap[item.Sku] = product;

                // Tạo bản ghi tồn kho ban đầu
                var inventory = new Inventory(product.Id, minimumStock: item.MinimumStock);
                inventory.AddStock(item.InitialStock);
                context.Inventories.Add(inventory);
                await context.SaveChangesAsync();
            }
            else
            {
                productMap[item.Sku] = existingProduct;
            }
        }

        // -------------------------------------------------------------
        // 4. NẠP 4 NHÀ CUNG CẤP NÔNG SẢN UY TÍN
        // -------------------------------------------------------------
        var suppliersData = new List<Supplier>
        {
            new("SUP-DALAT-01", "HTX Nông sản Hữu cơ Đơn Dương", "Nguyễn Văn Hùng", "02633845112", "donduong.organic@dalatfarm.vn", "Thị trấn Thạnh Mỹ, Huyện Đơn Dương, Tỉnh Lâm Đồng"),
            new("SUP-MOCCHAU-02", "Công ty Nông trường Xanh Mộc Châu", "Hoàng Thu Trang", "02123869223", "mocchaugreen@nongtruong.vn", "Tiểu khu Vườn Đào, TT. NT Mộc Châu, Tỉnh Sơn La"),
            new("SUP-TIENGIANG-03", "Vựa Trái cây Đặc sản Miền Tây", "Lê Quốc Bảo", "02733821445", "mientayfruit@traicaysaigon.vn", "Xã Mỹ Đức Đông, Huyện Cái Bè, Tỉnh Tiền Giang"),
            new("SUP-TAYBAC-04", "Xưởng Thảo mộc & Gia vị Rừng Tây Bắc", "Sùng A Dơ", "02143871999", "taybacspice@thaomocrung.vn", "Phường Sa Pả, Thị xã Sa Pa, Tỉnh Lào Cai")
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
        // 5. LIÊN KẾT NHÀ CUNG CẤP - SẢN PHẨM (SUPPLIER PRODUCTS)
        // -------------------------------------------------------------
        if (!await context.SupplierProducts.AnyAsync())
        {
            var supplierLinks = new List<(string SuppCode, string Sku)>
            {
                // HTX Đơn Dương: Rau củ & nấm
                ("SUP-DALAT-01", "RAU-CACHUA-01"),
                ("SUP-DALAT-01", "RAU-XALACH-02"),
                ("SUP-DALAT-01", "RAU-CAROT-03"),
                ("SUP-DALAT-01", "RAU-SUPLOR-04"),

                // Mộc Châu: Khoai tây, nấm, gừng
                ("SUP-MOCCHAU-02", "RAU-KHOAITAY-05"),
                ("SUP-MOCCHAU-02", "RAU-NAM-06"),
                ("SUP-MOCCHAU-02", "GIAVI-GUNG-05"),

                // Miền Tây: Trái cây đặc sản
                ("SUP-TIENGIANG-03", "TRAI-NHO-01"),
                ("SUP-TIENGIANG-03", "TRAI-CAMSANH-02"),
                ("SUP-TIENGIANG-03", "TRAI-XOAI-03"),
                ("SUP-TIENGIANG-03", "TRAI-THANHLONG-04"),
                ("SUP-TIENGIANG-03", "TRAI-BUOI-05"),

                // Tây Bắc: Gia vị rừng & hạt
                ("SUP-TAYBAC-04", "GIAVI-QUE-02"),
                ("SUP-TAYBAC-04", "GIAVI-HOAHOI-03"),
                ("SUP-TAYBAC-04", "HAT-QUAO-06")
            };

            foreach (var (suppCode, sku) in supplierLinks)
            {
                if (supplierMap.TryGetValue(suppCode, out var s) && productMap.TryGetValue(sku, out var p))
                {
                    context.SupplierProducts.Add(new SupplierProduct(s.Id, p.Id, p.CostPrice));
                }
            }
            await context.SaveChangesAsync();
        }

        // -------------------------------------------------------------
        // 6. NẠP ĐƠN NHẬP HÀNG MẪU (PURCHASE ORDERS) & LỊCH SỬ NHẬP KHO
        // -------------------------------------------------------------
        if (adminUser != null && !await context.PurchaseOrders.AnyAsync())
        {
            var supDalat = supplierMap["SUP-DALAT-01"];
            var supMocChau = supplierMap["SUP-MOCCHAU-02"];
            var supMienTay = supplierMap["SUP-TIENGIANG-03"];

            // Đơn 1: Đã nhận hàng thành công (Received)
            var pCachua = productMap["RAU-CACHUA-01"];
            var pCarot = productMap["RAU-CAROT-03"];
            var pSuplor = productMap["RAU-SUPLOR-04"];

            var po1 = new PurchaseOrder("PO-202610-001", supDalat.Id, adminUser.Id, DateTime.UtcNow.AddDays(-1));
            var itemsPo1 = new List<PurchaseOrderItem>
            {
                new(po1.Id, pCachua.Id, 60, pCachua.CostPrice),
                new(po1.Id, pCarot.Id, 70, pCarot.CostPrice),
                new(po1.Id, pSuplor.Id, 40, pSuplor.CostPrice)
            };
            po1.ReplaceItems(itemsPo1);
            po1.Confirm();
            po1.Receive(DateTime.UtcNow.AddDays(-1));
            context.PurchaseOrders.Add(po1);
            await context.SaveChangesAsync();

            // Ghi lịch sử giao dịch kho (InventoryTransaction) tương ứng
            foreach (var item in itemsPo1)
            {
                context.InventoryTransactions.Add(new InventoryTransaction(
                    productId: item.ProductId,
                    type: TransactionType.Import,
                    quantityChange: item.Quantity,
                    quantityAfter: item.Quantity,
                    createdByUserId: adminUser.Id,
                    purchaseOrderId: po1.Id,
                    note: $"Nhập kho theo đơn mua {po1.POCode} từ {supDalat.Name}"
                ));
            }

            // Đơn 2: Đang đặt hàng vận chuyển (Ordered)
            var pKhoaitay = productMap["RAU-KHOAITAY-05"];
            var pNam = productMap["RAU-NAM-06"];
            var po2 = new PurchaseOrder("PO-202610-002", supMocChau.Id, adminUser.Id, DateTime.UtcNow.AddDays(2));
            var itemsPo2 = new List<PurchaseOrderItem>
            {
                new(po2.Id, pKhoaitay.Id, 80, pKhoaitay.CostPrice),
                new(po2.Id, pNam.Id, 50, pNam.CostPrice)
            };
            po2.ReplaceItems(itemsPo2);
            po2.Confirm();
            context.PurchaseOrders.Add(po2);

            // Đơn 3: Bản nháp (Draft)
            var pXoai = productMap["TRAI-XOAI-03"];
            var pCam = productMap["TRAI-CAMSANH-02"];
            var po3 = new PurchaseOrder("PO-202610-003", supMienTay.Id, adminUser.Id, DateTime.UtcNow.AddDays(5));
            var itemsPo3 = new List<PurchaseOrderItem>
            {
                new(po3.Id, pXoai.Id, 100, pXoai.CostPrice),
                new(po3.Id, pCam.Id, 150, pCam.CostPrice)
            };
            po3.ReplaceItems(itemsPo3);
            context.PurchaseOrders.Add(po3);

            await context.SaveChangesAsync();
        }

        // -------------------------------------------------------------
        // 7. NẠP ĐƠN BÁN HÀNG MẪU (CUSTOMER ORDERS) CHO DASHBOARD & DOANH THU
        // -------------------------------------------------------------
        if (customer != null && !await context.Orders.AnyAsync())
        {
            var pCachua = productMap["RAU-CACHUA-01"];
            var pGaoST25 = productMap["GAO-ST25-01"];
            var pMatOng = productMap["BEP-MATONG-02"];
            var pNho = productMap["TRAI-NHO-01"];
            var pMacca = productMap["HAT-MACCA-02"];
            var pXoai = productMap["TRAI-XOAI-03"];
            var pCam = productMap["TRAI-CAMSANH-02"];
            var pMuoi = productMap["BEP-MUOIHONG-05"];
            var pDuong = productMap["BEP-DUONGPHEN-06"];

            // Đơn 1: Đã hoàn tất (Completed) - 2 ngày trước
            var order1 = new Order("ORD-202610-001", customer.Id, "Nguyễn Văn An", "0901234567", "123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM");
            order1.AddItem(pCachua.Id, 3, pCachua.SellingPrice);
            order1.AddItem(pGaoST25.Id, 2, pGaoST25.SellingPrice);
            order1.AddItem(pMatOng.Id, 1, pMatOng.SellingPrice);
            order1.CalculateTotal(shippingFee: 25000m);
            order1.Confirm();
            order1.StartProcessing();
            order1.Ship();
            order1.Complete();
            context.Orders.Add(order1);
            await context.SaveChangesAsync();

            var payment1 = new Payment(order1.Id, PaymentMethod.COD, order1.TotalAmount);
            payment1.MarkAsPaid("COD-ORD-001", DateTime.UtcNow.AddDays(-2));
            context.Payments.Add(payment1);

            // Đơn 2: Đã hoàn tất (Completed) - Hôm qua
            var order2 = new Order("ORD-202610-002", customer.Id, "Nguyễn Văn An", "0901234567", "123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM");
            order2.AddItem(pNho.Id, 2, pNho.SellingPrice);
            order2.AddItem(pMacca.Id, 1, pMacca.SellingPrice);
            order2.CalculateTotal(shippingFee: 30000m);
            order2.Confirm();
            order2.StartProcessing();
            order2.Ship();
            order2.Complete();
            context.Orders.Add(order2);
            await context.SaveChangesAsync();

            var payment2 = new Payment(order2.Id, PaymentMethod.BankTransfer, order2.TotalAmount);
            payment2.MarkAsPaid("MB-TRANS-987654", DateTime.UtcNow.AddDays(-1));
            context.Payments.Add(payment2);

            // Đơn 3: Đang xử lý (Processing)
            var order3 = new Order("ORD-202610-003", customer.Id, "Nguyễn Văn An", "0901234567", "123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM");
            order3.AddItem(pXoai.Id, 4, pXoai.SellingPrice);
            order3.AddItem(pCam.Id, 3, pCam.SellingPrice);
            order3.CalculateTotal(shippingFee: 20000m);
            order3.Confirm();
            order3.StartProcessing();
            context.Orders.Add(order3);

            // Đơn 4: Chờ duyệt (Pending)
            var order4 = new Order("ORD-202610-004", customer.Id, "Nguyễn Văn An", "0901234567", "123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM");
            order4.AddItem(pMuoi.Id, 2, pMuoi.SellingPrice);
            order4.AddItem(pDuong.Id, 3, pDuong.SellingPrice);
            order4.CalculateTotal(shippingFee: 25000m);
            context.Orders.Add(order4);

            await context.SaveChangesAsync();
        }
    }
}
