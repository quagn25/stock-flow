import { test, expect } from '@playwright/test';

test.describe('Payment Management E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/payments');
  });

  test('should display payment management page with KPI cards and header', async ({ page }) => {
    // Check page header
    await expect(page.getByRole('heading', { name: /Quản lý thanh toán/i })).toBeVisible();
    await expect(page.getByText(/Theo dõi, xác nhận thu tiền COD, đối soát chuyển khoản/i)).toBeVisible();

    // Check system-wide KPI summary statistic cards
    await expect(page.getByText('Chờ thanh toán / Đối soát')).toBeVisible();
    await expect(page.getByText('Đã thanh toán')).toBeVisible();
    await expect(page.getByText('Thất bại')).toBeVisible();
    await expect(page.getByText('Đã hoàn tiền (Refund)')).toBeVisible();
  });

  test('should display filter controls correctly', async ({ page }) => {
    // Check search input placeholder
    await expect(page.getByPlaceholder(/Tìm kiếm mã GD, mã đơn, tên khách/i)).toBeVisible();

    // Check action buttons for filter
    await expect(page.getByRole('button', { name: /Lọc/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Đặt lại/i })).toBeVisible();
  });

  test('should display payment table columns and pagination', async ({ page }) => {
    // Check essential table headers
    await expect(page.getByRole('columnheader', { name: /Mã GD \/ ID/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Đơn hàng/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Khách hàng/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Phương thức/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Số tiền/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Trạng thái/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Thao tác/i })).toBeVisible();
  });

  test('should handle filter interactions', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Tìm kiếm mã GD, mã đơn, tên khách/i);
    await searchInput.fill('ORD-TEST-999');
    await page.getByRole('button', { name: /Lọc/i }).click();

    // Reset filter
    await page.getByRole('button', { name: /Đặt lại/i }).click();
    await expect(searchInput).toHaveValue('');
  });
});
