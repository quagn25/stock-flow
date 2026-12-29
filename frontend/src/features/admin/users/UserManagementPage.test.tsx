import { describe, it, expect, beforeEach } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { server } from '../../../mocks/server';
import { renderWithProviders } from '../../../test-utils';
import { UserManagementPage } from './pages/UserManagementPage';
import type { AdminUserDetail, AdminUserListItem } from './types';

const API_URL = 'http://localhost:5075/api/admin/users';

const mockUsers: AdminUserListItem[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    fullName: 'Quản trị viên A',
    email: 'admin@stockflow.vn',
    role: 'Admin',
    isActive: true,
    createdAt: '2026-01-10T08:00:00Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    fullName: 'Nhân viên B',
    email: 'staff@stockflow.vn',
    role: 'Staff',
    isActive: false,
    createdAt: '2026-01-12T08:00:00Z',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    fullName: 'Khách hàng C',
    email: 'customer@stockflow.vn',
    role: 'Customer',
    isActive: true,
    createdAt: '2026-01-15T08:00:00Z',
  },
];

const mockCustomerDetail: AdminUserDetail = {
  id: '33333333-3333-3333-3333-333333333333',
  fullName: 'Khách hàng C',
  email: 'customer@stockflow.vn',
  phoneNumber: '0912345678',
  role: 'Customer',
  roles: ['Customer', 'Staff'],
  isActive: true,
  createdAt: '2026-01-15T08:00:00Z',
  updatedAt: '2026-01-16T09:00:00Z',
  customerId: 42,
  customerCode: 'CUST-0042',
};

const renderPage = () =>
  renderWithProviders(
    <MemoryRouter initialEntries={['/admin/users']}>
      <UserManagementPage />
    </MemoryRouter>
  );

describe('UserManagementPage', () => {
  beforeEach(() => {
    window.scrollTo = () => {};
    server.use(
      http.get(API_URL, ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get('page') ?? '1');
        const pageSize = Number(url.searchParams.get('pageSize') ?? '20');
        const search = url.searchParams.get('search')?.toLowerCase() ?? '';
        const role = url.searchParams.get('role');
        const isActiveParam = url.searchParams.get('isActive');

        let filtered = [...mockUsers];
        if (search) {
          filtered = filtered.filter(
            (u) =>
              u.fullName.toLowerCase().includes(search) ||
              u.email.toLowerCase().includes(search)
          );
        }
        if (role) {
          filtered = filtered.filter((u) => u.role === role);
        }
        if (isActiveParam !== null) {
          const activeBool = isActiveParam === 'true';
          filtered = filtered.filter((u) => u.isActive === activeBool);
        }

        return HttpResponse.json({
          items: filtered,
          page,
          pageSize,
          totalCount: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
          hasPreviousPage: page > 1,
          hasNextPage: false,
        });
      }),
      http.get(`${API_URL}/:id`, ({ params }) => {
        if (params.id === mockCustomerDetail.id) {
          return HttpResponse.json(mockCustomerDetail);
        }
        const found = mockUsers.find((u) => u.id === params.id);
        if (!found) {
          return HttpResponse.json({ message: 'Not found' }, { status: 404 });
        }
        return HttpResponse.json({
          ...found,
          phoneNumber: null,
          roles: [found.role],
          updatedAt: null,
          customerId: null,
          customerCode: null,
        } satisfies AdminUserDetail);
      })
    );
  });

  it('renders Admin, Staff, Customer users with statuses, totalCount, and hides customerCode from main table', async () => {
    renderPage();

    expect(await screen.findByText('Quản trị viên A')).toBeInTheDocument();
    expect(screen.getByText('Nhân viên B')).toBeInTheDocument();
    expect(screen.getByText('Khách hàng C')).toBeInTheDocument();

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Staff')).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();

    expect(screen.getAllByText('Đang hoạt động')).toHaveLength(2);
    expect(screen.getByText('Ngừng hoạt động')).toBeInTheDocument();
    expect(screen.getByText(/Tổng cộng:/)).toHaveTextContent('3');

    // CustomerCode must NOT appear in main table
    expect(screen.queryByText('CUST-0042')).not.toBeInTheDocument();

    // Out-of-scope buttons must NOT exist (check once to avoid slow repeated role queries in jsdom)
    const buttonLabels = screen
      .getAllByRole('button')
      .map((btn) => `${btn.textContent ?? ''} ${btn.getAttribute('aria-label') ?? ''}`.toLowerCase());
    expect(buttonLabels.some((label) => /khóa/.test(label))).toBe(false);
    expect(buttonLabels.some((label) => /đổi vai trò/.test(label))).toBe(false);
    expect(buttonLabels.some((label) => /xóa/.test(label))).toBe(false);
    expect(buttonLabels.some((label) => /đặt lại mật khẩu/.test(label))).toBe(false);
  }, 15000);

  it('shows error Alert with retry button and recovers on retry', async () => {
    let shouldFail = true;
    server.use(
      http.get(API_URL, () => {
        if (shouldFail) {
          shouldFail = false;
          return HttpResponse.json({ message: 'Server error' }, { status: 500 });
        }
        return HttpResponse.json({
          items: mockUsers,
          page: 1,
          pageSize: 20,
          totalCount: mockUsers.length,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        });
      })
    );

    renderPage();

    expect(
      await screen.findByText('Không thể tải danh sách người dùng')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Thử lại/i }));
    expect(await screen.findByText('Quản trị viên A')).toBeInTheDocument();
  });

  it('shows empty state when API returns no items', async () => {
    server.use(
      http.get(API_URL, () =>
        HttpResponse.json({
          items: [],
          page: 1,
          pageSize: 20,
          totalCount: 0,
          totalPages: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        })
      )
    );

    renderPage();

    expect(
      await screen.findByText('Không tìm thấy người dùng nào')
    ).toBeInTheDocument();
  });

  it('resets to page 1 when searching and preserves filter state after closing detail drawer', async () => {
    const requestedUrls: URL[] = [];
    server.use(
      http.get(API_URL, ({ request }) => {
        const url = new URL(request.url);
        requestedUrls.push(url);
        const search = url.searchParams.get('search')?.toLowerCase() ?? '';
        const filtered = search
          ? mockUsers.filter(
              (u) =>
                u.fullName.toLowerCase().includes(search) ||
                u.email.toLowerCase().includes(search)
            )
          : mockUsers;
        return HttpResponse.json({
          items: filtered,
          page: Number(url.searchParams.get('page') ?? '1'),
          pageSize: Number(url.searchParams.get('pageSize') ?? '20'),
          totalCount: filtered.length,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        });
      })
    );

    renderPage();

    expect(await screen.findByText('Khách hàng C')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Tìm theo họ tên, email...');
    fireEvent.change(searchInput, { target: { value: 'customer@stockflow.vn' } });
    fireEvent.keyDown(searchInput, { key: 'Enter', code: 'Enter', keyCode: 13 });

    await waitFor(() => {
      const lastUrl = requestedUrls[requestedUrls.length - 1];
      expect(lastUrl.searchParams.get('search')).toBe('customer@stockflow.vn');
      expect(lastUrl.searchParams.get('page')).toBe('1');
    });

    // Open detail drawer for Customer C
    const row = (await screen.findByText('Khách hàng C')).closest('tr');
    expect(row).not.toBeNull();
    fireEvent.click(within(row!).getByRole('button', { name: /Chi tiết/i }));

    // CustomerCode & full roles list visible inside drawer
    expect(await screen.findByText('CUST-0042')).toBeInTheDocument();
    const drawer = document.querySelector('.ant-drawer') as HTMLElement | null;
    expect(drawer).not.toBeNull();
    expect(within(drawer!).getAllByText('Customer').length).toBeGreaterThanOrEqual(1);
    expect(within(drawer!).getByText('Staff')).toBeInTheDocument();

    // Close drawer and verify search input filter is preserved
    const closeBtn = drawer!.querySelector('.ant-drawer-close') as HTMLElement | null;
    expect(closeBtn).not.toBeNull();
    fireEvent.click(closeBtn!);
    expect(searchInput).toHaveValue('customer@stockflow.vn');
  }, 15000);

  it('validates fields, preserves inputs on 409 conflict, and updates detail on success', async () => {
    let returnConflict = true;
    server.use(
      http.patch(`${API_URL}/${mockCustomerDetail.id}/profile`, async ({ request }) => {
        const body = (await request.json()) as {
          fullName: string;
          phoneNumber: string | null;
        };
        if (returnConflict) {
          returnConflict = false;
          return HttpResponse.json(
            { description: 'Số điện thoại đã tồn tại trên hệ thống.' },
            { status: 409 }
          );
        }
        return HttpResponse.json({
          ...mockCustomerDetail,
          fullName: body.fullName,
          phoneNumber: body.phoneNumber,
          updatedAt: '2026-02-01T10:00:00Z',
        });
      })
    );

    renderPage();

    const row = (await screen.findByText('Khách hàng C')).closest('tr');
    expect(row).not.toBeNull();
    fireEvent.click(within(row!).getByRole('button', { name: /Chỉnh sửa/i }));

    const dialog = await screen.findByRole('dialog');
    const nameInput = await within(dialog).findByLabelText('Họ tên');
    const phoneInput = within(dialog).getByLabelText('Số điện thoại');

    // Invalid phone regex
    fireEvent.change(phoneInput, { target: { value: '12345' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Lưu thay đổi/i }));
    expect(
      await within(dialog).findByText(
        'Số điện thoại không hợp lệ (định dạng Việt Nam).'
      )
    ).toBeInTheDocument();

    // Valid inputs -> 409 Conflict -> keeps form values intact
    fireEvent.change(nameInput, { target: { value: 'Khách hàng C Cập nhật' } });
    fireEvent.change(phoneInput, { target: { value: '0987654321' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Lưu thay đổi/i }));

    expect(
      await within(dialog).findByText('Số điện thoại đã tồn tại trên hệ thống.')
    ).toBeInTheDocument();
    expect(nameInput).toHaveValue('Khách hàng C Cập nhật');
    expect(phoneInput).toHaveValue('0987654321');

    // Retry -> succeeds and closes modal
    fireEvent.click(within(dialog).getByRole('button', { name: /Lưu thay đổi/i }));
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Chỉnh sửa hồ sơ người dùng/i })
      ).not.toBeInTheDocument();
    });
  }, 15000);

  it('supports role change, lockout with duration, and random password reset from detail drawer', async () => {
    let detailState: AdminUserDetail = { ...mockCustomerDetail };

    server.use(
      http.get(`${API_URL}/${mockCustomerDetail.id}`, () =>
        HttpResponse.json(detailState)
      ),
      http.put(`${API_URL}/${mockCustomerDetail.id}/role`, async ({ request }) => {
        const body = (await request.json()) as { role: string };
        detailState = { ...detailState, role: body.role, roles: [body.role] };
        return HttpResponse.json(detailState);
      }),
      http.patch(`${API_URL}/${mockCustomerDetail.id}/lockout`, async ({ request }) => {
        const body = (await request.json()) as { action: string; duration?: string };
        if (body.action === 'lock') {
          detailState = {
            ...detailState,
            isLockedOut: true,
            lockoutEnd: '2026-12-30T10:00:00Z',
          };
        } else {
          detailState = {
            ...detailState,
            isLockedOut: false,
            lockoutEnd: null,
            accessFailedCount: 0,
          };
        }
        return HttpResponse.json(detailState);
      }),
      http.post(`${API_URL}/${mockCustomerDetail.id}/reset-password`, () =>
        HttpResponse.json({
          temporaryPassword: 'Temp#Password99',
          unlocked: true,
        })
      )
    );

    renderPage();

    const row = (await screen.findByText('Khách hàng C')).closest('tr');
    expect(row).not.toBeNull();
    fireEvent.click(within(row!).getByRole('button', { name: /Chi tiết/i }));

    // 1. Change role -> Staff
    const changeRoleBtn = await screen.findByRole('button', { name: /Đổi vai trò/i });
    fireEvent.click(changeRoleBtn);
    const roleTitle = await screen.findByText('Đổi vai trò người dùng');
    const roleDialog = roleTitle.closest('.ant-modal') as HTMLElement;
    expect(roleDialog).not.toBeNull();
    fireEvent.click(within(roleDialog).getByRole('radio', { name: /Staff/i }));
    fireEvent.click(within(roleDialog).getByRole('button', { name: /Lưu vai trò/i }));
    expect(await screen.findByText('Đã đổi vai trò thành Staff.')).toBeInTheDocument();

    // 2. Lock with duration 1h -> Unlock button appears
    fireEvent.click(screen.getByRole('button', { name: /Khóa tạm thời/i }));
    const lockTitle = await screen.findByText('Khóa tạm thời tài khoản');
    const lockDialog = lockTitle.closest('.ant-modal') as HTMLElement;
    expect(lockDialog).not.toBeNull();
    fireEvent.click(within(lockDialog).getByRole('button', { name: /Xác nhận khóa/i }));
    expect(
      await screen.findByRole('button', { name: /Mở khóa lockout/i })
    ).toBeInTheDocument();

    // 3. Reset password -> generates random password shown once
    fireEvent.click(screen.getByRole('button', { name: /Tạo mật khẩu ngẫu nhiên/i }));
    const resetTitle = await screen.findByText('Đặt lại mật khẩu ngẫu nhiên');
    const resetDialog = resetTitle.closest('.ant-modal') as HTMLElement;
    expect(resetDialog).not.toBeNull();
    fireEvent.click(
      within(resetDialog).getByRole('button', { name: /Tạo mật khẩu ngẫu nhiên/i })
    );
    expect(
      await within(resetDialog).findByDisplayValue('Temp#Password99')
    ).toBeInTheDocument();
  }, 15000);
});
