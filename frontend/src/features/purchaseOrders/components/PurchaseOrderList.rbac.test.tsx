import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { setCredentials } from '../../auth/authSlice';
import PurchaseOrderManagementPage from '../pages/PurchaseOrderManagementPage';
import { PurchaseOrderStatus } from '../types';

describe('PurchaseOrder RBAC UI (F-NEW-6)', () => {
  it('hides Admin-only PO mutation buttons for Staff while keeping Create Draft visible', async () => {
    store.dispatch(
      setCredentials({
        userId: 'staff-1',
        email: 'staff@stockflow.vn',
        fullName: 'Nhân viên',
        roles: ['Staff'],
        accessToken: 'tok',
        refreshToken: 'ref',
      })
    );

    server.use(
      http.get('http://localhost:5075/api/Suppliers', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Products', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/PurchaseOrders', () =>
        HttpResponse.json([
          {
            id: 1,
            poCode: 'PO-001',
            supplierId: 1,
            supplierName: 'NCC A',
            status: PurchaseOrderStatus.Draft,
            totalAmount: 0,
            createdAt: '2026-12-21T00:00:00Z',
            items: [],
          },
          {
            id: 2,
            poCode: 'PO-002',
            supplierId: 1,
            supplierName: 'NCC A',
            status: PurchaseOrderStatus.Ordered,
            totalAmount: 0,
            createdAt: '2026-12-21T00:00:00Z',
            items: [],
          },
        ])
      )
    );

    render(
      <Provider store={store}>
        <MemoryRouter>
          <PurchaseOrderManagementPage />
        </MemoryRouter>
      </Provider>
    );

    expect(await screen.findByText('PO-001', {}, { timeout: 10000 })).toBeInTheDocument();
    const buttons = Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim());
    expect(buttons.some((t) => /Tạo đơn nhập hàng/i.test(t))).toBe(true);
    expect(buttons.some((t) => /^Sửa$/i.test(t))).toBe(false);
    expect(buttons.some((t) => /^Xác nhận$/i.test(t))).toBe(false);
    expect(buttons.some((t) => /^Nhận hàng$/i.test(t))).toBe(false);
    expect(buttons.some((t) => /^Hủy$/i.test(t))).toBe(false);
  }, 15000);
});
