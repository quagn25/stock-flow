---
target: "dashboard and customer page"
date: "2026-10-22T02:48:00Z"
total_score: 34
max_score: 40
na_heuristics: ""
p0_count: 0
p1_count: 2
p2_count: 2
p3_count: 1
---

# Impeccable Design Critique: Admin Dashboard & Customer Storefront

⚠️ DEGRADED: single-context (server restart interrupted sub-agent task runners)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3/4 | Nút làm mới ở Admin chưa có loading spinner; Bộ đếm ngược Deal ở Customer còn tĩnh. |
| 2 | Match System / Real World | 4/4 | Thuật ngữ chuẩn thực tế (Định mức tồn, Doanh thu, Fly-to-Cart, Giỏ hàng). |
| 3 | User Control and Freedom | 3/4 | Customer chưa có nút "Xóa bộ lọc" rõ ràng; Admin thiếu bộ lọc khoảng ngày tự chọn. |
| 4 | Consistency and Standards | 4/4 | Đồng bộ hoàn hảo qua Ant Design (Admin) và Storefront Design Tokens (Customer). |
| 5 | Error Prevention | 4/4 | Cảnh báo tồn kho nổi bật; Giới hạn số lượng mua hợp lý, không cho nhập số âm. |
| 6 | Recognition Rather Than Recall | 4/4 | Thẻ sản phẩm có ảnh, đánh giá sao, icon nét danh mục minh họa trực quan. |
| 7 | Flexibility and Efficiency | 3/4 | Admin thiếu phím tắt & thao tác hàng loạt; Customer có Quick View & Fly-to-Cart rất nhanh. |
| 8 | Aesthetic and Minimalist Design | 4/4 | Đạt chuẩn Vegist Home 17 thương mại cao cấp, loại bỏ hoàn toàn các lỗi AI-slop. |
| 9 | Error Recovery | 2/4 | Tìm kiếm không có kết quả bị fallback ngầm về tất cả sản phẩm thay vì báo rõ. |
| 10 | Help and Documentation | 3/4 | Có hotline hỗ trợ 24/7, ticker cam kết chất lượng, tooltip giải thích số liệu. |
| **Total** | | **34/40** | **High-Craft Commercial Experience (A-)** |

## Design Specificity Verdict

- **LLM Assessment**: Cả hai giao diện đều thể hiện cá tính sản phẩm rất rõ nét:
  - **Admin Dashboard**: Đúng chất công cụ quản trị vận hành kho hàng (Operate mode) với bảng màu tối giản, tương phản cao, thẻ KPI trung thực, không có biểu đồ giả lập hay số liệu phần trăm ảo.
  - **Customer Storefront**: Đậm chất cửa hàng nông sản thực phẩm hữu cơ Vegist (Persuade mode) với gam màu Terracotta `#cb4b27` và Xanh lá `#6ca027`, font chữ kép nghệ thuật (`sans-serif` đậm + `serif` in nghiêng), các thẻ ngà ấm `#fcfbf7` và icon nét thủ công.
- **Deterministic Scan**: Đã chạy công cụ kiểm tra tự động `impeccable detect --json` trên toàn bộ các file giao diện: **0 lỗi cấu trúc (exit code 0, 0 anti-patterns)**.

## Overall Impression
Hệ thống đạt chất lượng hoàn thiện rất cao sau các đợt refactor vừa qua. Điểm sáng lớn nhất là giao diện khách hàng nhìn hoàn toàn tự nhiên, chuẩn thương hiệu bán lẻ thực tế. Tuy nhiên, vẫn còn 2 điểm nghẽn UX quan trọng cần khắc phục: **trải nghiệm tìm kiếm khi không có kết quả** và **độ co giãn trên màn hình di động nhỏ (<768px)**.

## What's Working
1. **Thẩm mỹ thương mại điện tử chuẩn mực**: Bảng màu đất nung và xanh lá ô liu mang lại cảm giác nông sản tươi sạch, tin cậy cao.
2. **Hiệu ứng vi mô mượt mà**: Hoạt ảnh Fly-to-Cart bay trực tiếp vào giỏ hàng, modal Quick View xem nhanh, và vòng quay Hero banner tự động chuyển slide mỗi 5s.
3. **Kiến trúc thành phần tách bạch**: Thư viện `@/components/storefront` giúp tái sử dụng hoàn hảo cho các trang sau.

## Priority Issues

### [P1] Trạng thái tìm kiếm không có kết quả (Zero-Result Search State)
- **Vấn đề**: Khi người dùng gõ từ khóa tìm kiếm không tồn tại (ví dụ: "thịt bò") hoặc lọc một danh mục chưa có hàng, trang hiện đang tự động fallback về hiển thị toàn bộ sản phẩm `dbProducts`.
- **Hệ quả**: Người mua tưởng rằng sản phẩm hiển thị là kết quả tìm kiếm của mình, gây hiểu lầm và mất niềm tin.
- **Cách sửa**: Hiển thị component Empty State lịch sự: *"Không tìm thấy sản phẩm phù hợp với từ khóa '[từ khóa]'. Hãy thử tìm từ khóa khác hoặc Xóa bộ lọc"* kèm nút xóa tìm kiếm.
- **Lệnh khuyến nghị**: `/impeccable clarify` hoặc `/impeccable harden`

### [P1] Tối ưu hóa hiển thị trên di động nhỏ (<768px)
- **Vấn đề**: Thanh điều hướng nổi dạng viên thuốc (`CustomerLayout`) và thanh tìm kiếm ở Header quá rộng, khi xem trên màn hình điện thoại dưới 640px dễ bị tràn ngang hoặc dồn chữ.
- **Hệ quả**: Trải nghiệm người dùng di động (chiếm 60-70% khách mua sắm online) bị ảnh hưởng thao tác chạm.
- **Cách sửa**: Bổ sung Drawer menu (hamburger) cho di động và icon kính lúp mở popover tìm kiếm khi ở màn hình nhỏ.
- **Lệnh khuyến nghị**: `/impeccable adapt`

### [P2] Bộ lọc khoảng ngày tự chọn & Phản hồi tải dữ liệu ở Admin Dashboard
- **Vấn đề**: Biểu đồ doanh thu chỉ có nút chuyển "Theo Ngày" / "Theo Tháng", thiếu bộ lọc chọn khoảng ngày tùy chỉnh (`RangePicker`). Nút "Làm mới" chưa có hiệu ứng xoay spinner khi đang fetch lại dữ liệu.
- **Hệ quả**: Quản lý kho không kiểm tra được doanh số theo tuần cụ thể; bấm làm mới không biết hệ thống đã nhận lệnh hay chưa.
- **Cách sửa**: Thêm `DatePicker.RangePicker` và gắn cờ `loading={isMetricsLoading}` vào nút Làm mới.
- **Lệnh khuyến nghị**: `/impeccable polish`

### [P2] Khả năng tiếp cận (Accessibility / ARIA Labels) cho các nút chỉ có Icon
- **Vấn đề**: Các nút tròn hành động (Yêu thích, Xem nhanh, Thêm giỏ hàng, Mũi tên banner) chưa có thuộc tính `aria-label`.
- **Hệ quả**: Các công cụ đọc màn hình (Screen Reader) cho người khiếm thị không đọc được chức năng của nút.
- **Cách sửa**: Bổ sung `aria-label="Thêm vào giỏ hàng"`, `aria-label="Xem nhanh"`, `aria-label="Yêu thích"` vào các thẻ `<button>`.
- **Lệnh khuyến nghị**: `/impeccable harden`

### [P3] Đồng hồ đếm ngược Deal of the Day đang là văn bản tĩnh
- **Vấn đề**: Nhãn `KẾT THÚC TRONG: 08 : 42 : 19` là chữ cố định, không nhảy giây theo thời gian thực.
- **Hệ quả**: Khách hàng nhận ra đây là thời gian giả lập, giảm tính khẩn cấp của chương trình Flash Sale.
- **Cách sửa**: Tạo hook `useCountdown` nhỏ để các con số giây và phút đếm lùi thực tế mỗi giây.
- **Lệnh khuyến nghị**: `/impeccable polish`

## Persona Red Flags

- **Alex (Quản lý kho / Power User)**: Muốn đặt hàng nhập bổ sung nhanh khi thấy cảnh báo hàng sắp hết, nhưng hiện tại phải bấm chuyển trang rồi tạo từng đơn PO thủ công, thiếu nút "Tạo nhanh đơn nhập hàng loạt cho các mặt hàng cảnh báo".
- **Jordan (Người mua hàng trên điện thoại)**: Thanh điều hướng dạng viên thuốc quá dài trên mobile, dễ bấm nhầm giữa nút Wishlist và Giỏ hàng; khi tìm kiếm từ khóa sai chính tả không thấy gợi ý tìm kiếm thay thế.

## Minor Observations
- Nút "Sao chép mã ngay" (VEGIST50) đã sao chép vào clipboard, nhưng nên đổi tạm chữ nút thành `ĐÃ SAO CHÉP ✓` trong 2 giây để người dùng nhận diện trực quan tức thì.
- Ở Admin Dashboard, danh sách đơn hàng gần đây nên cho phép click trực tiếp vào từng dòng để mở xem chi tiết đơn hàng (Drawer) thay vì chỉ có link nhỏ ở góc.

## Questions to Consider
1. *"Chúng ta có nên thêm một thanh thông báo tồn kho khẩn cấp trên đầu trang Admin cho các sản phẩm đã về mức 0 (hết sạch hàng) không?"*
2. *"Trang Customer có cần thêm phân trang (Pagination) hoặc nút 'Xem thêm sản phẩm' khi số lượng nông sản trong DB vượt quá 20 sản phẩm không?"*
