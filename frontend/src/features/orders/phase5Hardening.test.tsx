import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { store } from '../../store';
import { docTienBangChu } from '../../components/common/WarehouseDocumentPrintModal';
import OrderFilters from './components/OrderFilters';
import OrderDetailDrawer from './components/OrderDetailDrawer';
import { InventoryDetailDrawer } from '../inventory/components/InventoryDetailDrawer';

describe('Phase 5 Hardening fixes', () => {
  it('docTienBangChu guards NaN and Infinity cleanly', () => {
    expect(docTienBangChu(NaN)).toBe('Không đồng');
    expect(docTienBangChu(Infinity)).toBe('Không đồng');
    expect(docTienBangChu(0)).toBe('Không đồng');
  });

  it('OrderFilters explicitly clears fromDate and toDate when dateRange is empty', async () => {
    const onFilter = vi.fn();
    render(
      <OrderFilters
        initialValues={{ fromDate: '2026-12-01T00:00:00Z', toDate: '2026-12-21T00:00:00Z' }}
        onFilter={onFilter}
        onReset={vi.fn()}
      />
    );

    const filterBtn = screen.getByRole('button', { name: /^Lọc$/i });
    fireEvent.click(filterBtn);

    await vi.waitFor(() => expect(onFilter).toHaveBeenCalledTimes(1));
    const arg = onFilter.mock.calls[0][0];
    expect('fromDate' in arg && arg.fromDate === undefined).toBe(true);
    expect('toDate' in arg && arg.toDate === undefined).toBe(true);
  });

  it('OrderDetailDrawer disables shipping edit buttons for Cancelled orders', async () => {
    server.use(
      http.get('http://localhost:5075/api/admin/orders/50', () =>
        HttpResponse.json({
          id: 50,
          orderCode: 'ORD-50',
          customerId: 1,
          customerName: 'A',
          status: 'Cancelled',
          subTotal: 10000,
          shippingFee: 0,
          discountAmount: 0,
          totalAmount: 10000,
          recipientName: 'A',
          recipientPhone: '0901',
          shippingAddress: 'Addr',
          createdAt: '2026-12-21T00:00:00Z',
          items: [],
          allowedActions: [],
        })
      )
    );

    render(
      <Provider store={store}>
        <OrderDetailDrawer orderId={50} onClose={vi.fn()} />
      </Provider>
    );

    const editBtn = await screen.findByRole('button', { name: /Gán Mã Vận Đơn/i });
    expect(editBtn).toBeDisabled();
  }, 15000);

  it('InventoryDetailDrawer does not fetch when visible is false', async () => {
    let called = false;
    server.use(
      http.get('http://localhost:5075/api/inventory/99', () => {
        called = true;
        return HttpResponse.json({ productId: 99, productName: 'Test', sku: 'T', quantity: 1, minimumStock: 1, isLowStock: false, categoryName: 'C' });
      })
    );

    render(
      <Provider store={store}>
        <InventoryDetailDrawer productId={99} visible={false} onClose={vi.fn()} />
      </Provider>
    );

    await new Promise((r) => setTimeout(r, 150));
    expect(called).toBe(false);
  });
});
