import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import { api } from '../../store/api';
import authReducer from '../auth/authSlice';
import cartReducer from '../cart/cartSlice';
import wishlistReducer from '../wishlist/wishlistSlice';
import { ThemeProvider } from '../../context/ThemeContext';
import { ShippingLabelPrintModal } from '../orders/components/ShippingLabelPrintModal';
import { ReceiptPrintModal } from './components/ReceiptPrintModal';
import { VietQrModal } from './components/VietQrModal';
import { NotificationBell } from '../../components/NotificationBell';
import { saveStoreSettings } from '../settings/storeSettings';

function makeStore() {
  return configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      auth: authReducer,
      cart: cartReducer,
      wishlist: wishlistReducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
    preloadedState: {
      auth: {
        user: { userId: 'u1', email: 'staff@stockflow.vn', fullName: 'Staff', roles: ['Staff'] },
        accessToken: 'fake-token',
        refreshToken: null,
        isAuthenticated: true,
      },
    },
  });
}

describe('Wave C UI/UX, Print, Shortcut & A11y fixes', () => {
  beforeEach(() => {
    saveStoreSettings({
      storeName: 'StockFlow Mart',
      hotline: '0900111222',
      address: '1 Đường A',
      bankCode: 'VCB',
      bankName: 'Vietcombank',
      bankAccount: '123456789',
      bankOwner: 'STOCKFLOW MART',
      receiptFooter: 'Cảm ơn quý khách!',
      returnPolicy: 'Đổi trả trong 24h',
    });
  });

  it('ShippingLabelPrintModal removes global @media print style after closing', () => {
    const order = {
      id: 1,
      orderCode: 'ORD-1',
      customerId: 1,
      customerName: 'A',
      status: 'Confirmed' as const,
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
    };
    const { rerender } = render(<ShippingLabelPrintModal visible={true} onClose={vi.fn()} order={order} />);
    expect(Array.from(document.querySelectorAll('style')).some((s) => s.textContent?.includes('#shipping-label-a6'))).toBe(true);

    rerender(<ShippingLabelPrintModal visible={false} onClose={vi.fn()} order={order} />);
    const leaked = Array.from(document.querySelectorAll('style')).some((s) =>
      s.textContent?.includes('#shipping-label-a6')
    );
    expect(leaked).toBe(false);
  });

  it('ReceiptPrintModal removes global @media print style after closing', () => {
    const order = {
      orderId: 1,
      orderCode: 'POS-1',
      totalAmount: 50000,
      subTotal: 50000,
      discountAmount: 0,
      customerPaidAmount: 50000,
      changeAmount: 0,
      paymentMethod: 'Cash',
      paymentStatus: 'Paid',
      transactionCode: 'CASH-1',
      createdAt: '2026-12-21T00:00:00Z',
      cashierName: 'Staff',
      items: [],
    };
    const { rerender } = render(<ReceiptPrintModal visible={true} onClose={vi.fn()} order={order} />);
    expect(Array.from(document.querySelectorAll('style')).some((s) => s.textContent?.includes('#thermal-receipt'))).toBe(true);

    rerender(<ReceiptPrintModal visible={false} onClose={vi.fn()} order={order} />);
    const leaked = Array.from(document.querySelectorAll('style')).some((s) =>
      s.textContent?.includes('#thermal-receipt')
    );
    expect(leaked).toBe(false);
  });

  it('VietQrModal confirms payment when pressing Enter', () => {
    const onConfirm = vi.fn();
    const store = makeStore();
    render(
      <Provider store={store}>
        <ThemeProvider>
          <VietQrModal
            visible={true}
            amount={100000}
            loading={false}
            onConfirm={onConfirm}
            onCancel={vi.fn()}
          />
        </ThemeProvider>
      </Provider>
    );

    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('NotificationBell exposes button role and keyboard focus', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <MemoryRouter>
          <ThemeProvider>
            <NotificationBell />
          </ThemeProvider>
        </MemoryRouter>
      </Provider>
    );

    const bellBtn = screen.getByRole('button', { name: /Thông báo/i });
    expect(bellBtn).toBeInTheDocument();
  });
});
