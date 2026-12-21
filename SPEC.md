# Spec: Hoàn thiện StockFlow (Đồng bộ hiện tại, CI/CD, Lô/HSD & Barcode/QR)

## Assumptions
1. Database chính của backend là MySQL (`MySqlConnector`) qua Entity Framework Core (.NET 10).
2. `data-platform` chạy độc lập bằng Python 3.11+ / DuckDB và được kiểm thử riêng qua `data-platform-ci.yml`.
3. Các thay đổi đang có trong git working tree (đồng bộ enum/mapping, `TotalOrders`, `data-platform`) được giữ lại và hoàn thiện, không revert.
4. Xuất kho theo lô (khi triển khai Batch/Expiry) mặc định áp dụng **FEFO** (hết hạn sớm xuất trước).

---

## Objective
Đưa dự án `stock-flow` từ trạng thái đang làm dở sang hoàn chỉnh và sẵn sàng kiểm thử/triển khai:
1. **Chốt gọn phần việc đang dở trong git**: dọn sạch lỗi ESLint liên quan đến các file đang sửa, kiểm thử `data-platform`, và tổ chức commit sạch sẽ.
2. **Hoàn thiện CI/CD & Containerization**: điền đầy đủ `.github/workflows/ci.yml`, `.github/workflows/cd.yml`, `Dockerfile`, `docker-compose.yml` (hiện đang 0 bytes).
3. **Quản lý lô hàng & Hạn sử dụng (Batch/Expiry + FEFO)**: theo dõi tồn kho theo từng lô nhập, ngày sản xuất, hạn sử dụng, và cảnh báo sắp hết hạn.
4. **Mở rộng Barcode/QR**: in tem nhãn Barcode/QR sản phẩm và hỗ trợ quét barcode tại màn hình Nhập kho / Kiểm kê.

---

## Tech Stack
- **Backend**: .NET 10 (`StockFlow.API`, `StockFlow.Application`, `StockFlow.Domain`, `StockFlow.Infrastructure`), EF Core, AutoMapper, xUnit (`StockFlow.UnitTests`, `StockFlow.IntegrationTests`).
- **Frontend**: React 19, TypeScript, Vite 6/8, Ant Design 6, Redux Toolkit, Vitest + Testing Library, Playwright, ESLint.
- **Data Platform**: Python 3.11+, DuckDB, pytest, ruff.

---

## Commands
- **Backend test**: `dotnet test backend/StockFlow.slnx --no-restore`
- **Frontend lint**: `cd frontend && npm run lint`
- **Frontend test**: `cd frontend && npm test`
- **Frontend build**: `cd frontend && npm run build`
- **Data Platform test & lint**: `cd data-platform && pytest && ruff check src tests`

---

## Project Structure
- `backend/src/` → Clean Architecture (.NET: Domain, Application, Infrastructure, API)
- `backend/tests/` → `StockFlow.UnitTests` và `StockFlow.IntegrationTests`
- `frontend/src/features/` → Feature-based modules (products, orders, inventory, purchaseOrders, pos, reports, ...)
- `data-platform/` → Analytical pipeline (Python/DuckDB) + tests
- `.github/workflows/` → CI/CD pipelines (`ci.yml`, `cd.yml`, `data-platform-ci.yml`)

---

## Code Style
- **Backend**: Clean Architecture, Domain entities đóng gói invariant qua constructor/method (`private set`), trả kết quả qua `Result<T>`, async suffix `Async`.
- **Frontend**: TypeScript strict, functional components, Ant Design + RTK Query hooks. Tránh `any` (`@typescript-eslint/no-explicit-any`).

```csharp
// Domain entity invariant pattern (StockFlow.Domain)
public void RemoveStock(int amount)
{
    if (amount <= 0) throw new ArgumentException("Số lượng xuất kho phải lớn hơn 0.", nameof(amount));
    if (Quantity < amount) throw new BusinessRuleException($"Sản phẩm có ID {ProductId} không đủ số lượng trong kho.");
    Quantity -= amount;
}
```

---

## Testing Strategy
- **Backend**: Unit tests cho Domain/Application services/mappings (`StockFlow.UnitTests`) và Integration tests cho API endpoints (`StockFlow.IntegrationTests`). Mọi thay đổi backend phải pass toàn bộ `dotnet test`.
- **Frontend**: Component & utility unit tests bằng Vitest (`*.test.ts`, `*.test.tsx`), `npm run build` (`tsc -b && vite build`), và `npm run lint`.
- **Data Platform**: `pytest` và `ruff check`.

---

## Boundaries
- **Always**: Chạy `dotnet test`, `npm test`, `npm run build` trước khi báo hoàn thành; giữ nguyên comments/docstrings không liên quan; tách commit theo nhóm logic.
- **Ask first**: Thay đổi database schema (tạo EF Core migration mới cho `InventoryBatch`), thêm NuGet/npm dependencies mới, cấu hình push registry trong `cd.yml`.
- **Never**: Commit secrets/`.env`, xoá hoặc skip test đang fail để ép xanh, dùng `any` mới trong các file TypeScript vừa sửa.

---

## Success Criteria
1. `dotnet test backend/StockFlow.slnx --no-restore` pass 100% (0 failed, 0 skipped).
2. `cd frontend && npm test` và `npm run build` pass 100%; các file frontend đang sửa không còn lỗi ESLint mới.
3. `cd data-platform && pytest && ruff check src tests` pass (sau khi cài môi trường dev).
4. `.github/workflows/ci.yml`, `cd.yml`, `Dockerfile`, `docker-compose.yml` hoạt động hợp lệ (không còn 0 bytes).
5. (Nếu duyệt phạm vi mở rộng) Luồng Nhập lô → Xuất kho FEFO → Cảnh báo hết hạn và In/Quét Barcode hoạt động end-to-end kèm unit tests.

---

## Open Questions
1. Bạn muốn **dừng ở việc hoàn thiện & commit phần việc hiện tại** (fix lint + test `data-platform` + hoàn thiện `ci.yml`/`cd.yml`/`Dockerfile`/`docker-compose.yml`), hay **làm luôn cả phần Quản lý lô/HSD (FEFO) và mở rộng Barcode/QR**?
2. Nếu làm **CI/CD**, bạn có muốn `cd.yml` push Docker image lên GitHub Container Registry (`ghcr.io`) hay chỉ build kiểm tra?
3. Nếu làm **Quản lý lô & HSD**, khi xuất kho bán hàng/POS có cần cho nhân viên **chọn lô thủ công** ngoài mặc định FEFO không?
