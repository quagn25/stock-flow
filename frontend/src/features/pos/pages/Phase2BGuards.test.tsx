import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { ThemeProvider } from '../../../context/ThemeContext';
import { setCredentials } from '../../auth/authSlice';
import { addToCart, applyCoupon, setCheckoutOpen } from '../../cart/cartSlice';
import { CheckoutModal } from '../../cart/components/CheckoutModal';
import { PosPage } from './PosPage';

describe('Phase 2B PosPage & CheckoutModal guards (F-NEW-8, F-NEW-9)', () => {
  beforeEach(() => {
    localStorage.clear();
    store.dispatch(
      setCredentials({
        userId: 'admin-1',
        email: 'admin@stockflow.vn',
        fullName: 'Admin',
        roles: ['Admin'],
        accessToken: 'tok',
        refreshToken: 'ref',
      })
    );
  });

  it('PosPage ignores F8 shortcut when cart is empty (F-NEW-8)', async () => {
    let checkoutCalled = false;
    server.use(
      http.get('http://localhost:5075/api/Products', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Categories', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/inventory', () =>
        HttpResponse.json({ items: [], totalCount: 0, pageNumber: 1, pageSize: 500, totalPages: 0 })
      ),
      http.post('http://localhost:5075/api/pos/checkout', () => {
        checkoutCalled = true;
        return HttpResponse.json({});
      })
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <PosPage />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    const transferRadio = await screen.findByText(/Chuyển khoản|VietQR/i);
    fireEvent.click(transferRadio);

    fireEvent.keyDown(window, { key: 'F8' });
    await new Promise((r) => setTimeout(r, 150));
    expect(checkoutCalled).toBe(false);
    expect(screen.queryByText(/Thanh toán Chuyển khoản VietQR tại quầy/i)).not.toBeInTheDocument();
  });

  it('CheckoutModal omits couponCode when subtotal drops below minOrderAmount (F-NEW-9)', async () => {
    let sentBody: Record<string, unknown> | null = null;
    server.use(
      http.get('http://localhost:5075/api/customers/me/addresses', () =>
        HttpResponse.json([
          {
            id: 10,
            recipientName: 'Nguyễn A',
            phone: '0901234567',
            addressLine: '123 Lê Lợi',
            ward: 'Bến Nghé',
            district: 'Q1',
            province: 'TP.HCM',
            isDefault: true,
          },
        ])
      ),
      http.get('http://localhost:5075/api/coupons/available', () => HttpResponse.json([])),
      http.post('http://localhost:5075/api/orders', async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: 99, orderCode: 'ORD-99', totalAmount: 80000 });
      })
    );

    store.dispatch(
      addToCart({
        item: {
          productId: 1,
          sku: 'SUA-1',
          name: 'Sữa tươi',
          sellingPrice: 80000,
        },
        quantity: 1,
      })
    );
    store.dispatch(
      applyCoupon({
        code: 'MIN150K',
        discountType: 2,
        discountValue: 20000,
        discountAmount: 20000,
        minOrderAmount: 150000,
      })
    );
    store.dispatch(setCheckoutOpen(true));

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <CheckoutModal />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    const submitBtn = await screen.findByRole('button', { name: /Xác nhận đặt đơn|Đặt hàng/i });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());
    fireEvent.click(submitBtn);

    await waitFor(() => expect(sentBody).not.toBeNull());
    expect(sentBody?.['couponCode']).toBeUndefined();
    vi.restoreAllMocks();
  }, 15000);
});
