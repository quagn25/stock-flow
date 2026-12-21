# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Chủ cửa hàng / Quản trị viên (`Admin` — ưu tiên chính):** Quản lý toàn bộ vận hành 1 siêu thị mini tại Việt Nam trên máy tính (theo dõi Xuất–Nhập–Tồn, giá vốn bình quân, lãi gộp, lô hàng & hạn sử dụng FEFO, phê duyệt đơn hàng, nhập dữ liệu sản phẩm bằng Excel, nhà cung cấp, mã giảm giá, cấu hình hệ thống và phân quyền).
- **Nhân viên bán hàng / Kho (`Staff` — ưu tiên chính):** Vận hành quầy thu ngân POS (quét mã vạch, tiền mặt / VietQR, in bill), xử lý/đóng gói đơn online, kiểm kê, xem cảnh báo hết hàng và cách ly lô hư hỏng. **Không** được xem giá vốn, báo cáo tài chính/doanh thu, chỉnh giá bán hay sửa dữ liệu gốc và cấu hình hệ thống.
- **Khách hàng (`Customer` — hỗ trợ đặt nhanh nội thành):** Mua thực phẩm & hàng tiêu dùng thiết yếu trực tuyến (điện thoại và desktop), xem tình trạng hàng, chọn nhanh mã giảm giá hợp lệ, theo dõi đơn, tự hủy khi `Pending`, mua lại nhanh từ đơn cũ và đánh giá sản phẩm.

## Product Purpose

StockFlow là hệ thống quản lý bán hàng và kho hợp nhất (Storefront + POS + Quản trị kho XNT/FEFO) cho **1 siêu thị mini / cửa hàng thực phẩm tại Việt Nam**. Thành công được đo bằng: tồn kho khớp tuyệt đối giữa sổ kho, lô hàng và bán hàng; hạn chế thất thoát hàng cận date; thao tác thu ngân và đặt hàng online nhanh, rõ ràng và trung thực.

## Positioning

Khác với website bán hàng thông thường hoặc file Excel thủ công, StockFlow nối liền trực tiếp quầy POS quét mã vạch, đơn online, đơn nhập hàng (PO) và **quản lý lô hàng & hạn sử dụng theo nguyên tắc FEFO** (lô hết hạn sớm xuất trước) kèm báo cáo XNT & lãi gộp theo giá vốn thực tế (`OrderItem.UnitCost` snapshot) trong một hệ thống duy nhất.

## Operating Context

- **Quy mô vận hành:** 1 siêu thị mini thực phẩm & hàng tiêu dùng thiết yếu tại Việt Nam (6 nhóm ngành hàng mẫu: rau củ & trái cây tươi, sữa & chế phẩm từ sữa, đồ uống & giải khát, thực phẩm khô & mì ăn liền, gia vị & dầu ăn, bánh kẹo & đồ ăn vặt).
- **Công cụ & thiết bị:** Máy tính để bàn/laptop cho Admin & quầy POS (hỗ trợ máy quét mã vạch, phím tắt `F2`/`F8`/`F9`, in bill nhiệt, QR VietQR); điện thoại/desktop cho khách đặt hàng online.
- **Quy trình nghiệp vụ cốt lõi:** Nhập kho theo PO & lô HSD → Xuất bán POS/Online theo FEFO → Cảnh báo tồn tối thiểu & lô sắp hết hạn (≤ 30 ngày) → Kiểm kê đối soát & điều chỉnh (`AdjustmentIn`/`AdjustmentOut`) → Nhập/Xuất Excel danh mục & báo cáo XNT.
- **Quyền hạn (RBAC nghiêm ngặt):** Chỉ `Admin` có quyền hạn cao nhất đối với giá vốn/giá bán, nhập Excel, chỉnh dữ liệu gốc, điều chỉnh tồn thủ công, chiết khấu thủ công tại POS, báo cáo doanh thu/lãi gộp và cấu hình cửa hàng.

## Capabilities and Constraints

- **Đã triển khai:** ASP.NET Core (.NET 10) + MySQL + EF Core; React 19 + TypeScript + Ant Design + Redux Toolkit; Python/DuckDB `data-platform` riêng biệt.
- **Quy ước ngôn ngữ & tiền tệ:** 100% tiếng Việt tự nhiên cho giao diện và nội dung người dùng cuối; tiền tệ VNĐ (`₫`).
- **Ràng buộc dữ liệu:** Mã vạch chuẩn EAN-13 cho quét tại quầy; không lưu mật khẩu seed cứng trong mã nguồn (đọc từ `Seed:*` config/User Secrets); bảo toàn khách lẻ mặc định `KH-RETAIL` cho POS.
- **Điểm chưa chốt (cần chủ cửa hàng bổ sung trước khi vận hành thật):** Địa chỉ cửa hàng chính thức, hotline/email liên hệ thật, tài khoản ngân hàng VietQR chính thức, và một chính sách miễn phí giao hàng duy nhất (cần đồng bộ lại giữa Storefront, Giỏ hàng và Checkout).

## Brand Commitments

- **Tên thương hiệu duy nhất:** **StockFlow** cho cả Storefront, Auth, POS, Admin và các file Excel xuất/mẫu.
- **Loại bỏ hoàn toàn tên cũ "Vegist":** Không dùng tên, mã giảm giá (`VEGIST50`, `VEGIST100`), email/SĐT mẫu, nội dung nông trại hữu cơ tiếng Anh hay placeholder Latin từ template cũ.
- **Giọng điệu:** Rõ ràng, thực tế, tiếng Việt chuẩn nghiệp vụ bán lẻ/siêu thị mini Việt Nam; không phóng đại hay dùng copy tiếng Anh trang trí.

## Evidence on Hand

- **Dữ liệu mẫu Siêu thị mini chuẩn hóa:**
  - `backend/src/StockFlow.Infrastructure/Persistence/Seed/ProductSeeder.cs` (6 danh mục, 30 SKU EAN-13 hợp lệ, 5 NCC, 12 PO, lô FEFO đủ 4 trạng thái `Active`/`Depleted`/`Expired`/`Quarantined`, 4 coupon `CHAO2026`, `GIAM20K`, `SIEUTHI15`, `TETHE2026`, 50 đơn hàng POS/Online 60 ngày, kiểm kê lệch).
  - `docs/Mau_Du_Lieu_Sieu_Thi_Mini_StockFlow.xlsx` (file nhập mẫu 11 cột chuẩn tương thích `POST /api/products/import-excel`).
- **Dữ liệu CHƯA có (tuyệt đối không tự bịa lên UI):** Đánh giá/lượt bán thật của khách hàng, phần trăm giảm giá ngoài coupon thật, số liệu so sánh kỳ trước khi backend không trả về, đồng hồ flash-sale đếm ngược giả, thông tin pháp lý/địa chỉ/hotline thật, và bộ ảnh sản phẩm tự chụp riêng của cửa hàng (hiện đang dùng ảnh Unsplash minh họa).

## Product Principles

1. **Trung thực dữ liệu là ưu tiên số một:** Không hiển thị số liệu ước lượng ngầm, giá gạch ngang ảo, lượt bán bịa hay cảnh báo sai sự thật. Khi chưa có dữ liệu, hiển thị `—` hoặc trạng thái rỗng rõ nghĩa.
2. **Phân quyền rõ ràng, bảo vệ số liệu nhạy cảm:** Chỉ `Admin` thấy và sửa giá vốn, báo cáo tài chính, dữ liệu gốc và chiết khấu thủ công; mọi vai trò khác chỉ thấy đúng thông tin cần để làm việc.
3. **Ưu tiên tốc độ thao tác quầy & kho:** POS, xử lý đơn hàng, cảnh báo FEFO và nhập Excel phải ít bước, dễ quét mắt và hạn chế tối đa nhầm lẫn.
4. **Một ngôn ngữ, một thương hiệu, một chính sách nhất quán:** Toàn bộ Storefront, Auth, POS, Admin và file xuất dùng duy nhất tên StockFlow, tiếng Việt tự nhiên và số liệu thống nhất giữa các màn hình.
5. **Tiện lợi thực dụng cho khách mua hàng định kỳ:** Tối ưu các thao tác lặp lại (Mua lại 1 chạm, chọn nhanh voucher đủ điều kiện, tự hủy đơn chờ xác nhận, đồng bộ danh sách yêu thích).

## Accessibility & Inclusion

- Hỗ trợ điều hướng bàn phím rõ ràng (`:focus-visible`, phím tắt quầy POS), tôn trọng `prefers-reduced-motion`, tương thích cả Light/Dark mode nhất quán trên toàn bộ màn hình Admin, Staff, POS và Storefront, và hiển thị tốt trên cả desktop lẫn mobile.
