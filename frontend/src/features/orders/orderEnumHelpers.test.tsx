import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { store } from '../../store';
import { ThemeProvider } from '../../context/ThemeContext';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { ShippingLabelPrintModal } from './components/ShippingLabelPrintModal';
import PaymentHistoryTimeline from '../payments/components/PaymentHistoryTimeline';
import type { OrderDto } from './types';

const makeNumericOrder = (method: number, status: number): OrderDto =>
  ({
    id: 42,
    orderCode: 'ORD-20261221-0042',
    customerId: 1,
    customerName: 'Nguyễn Văn A',
    status: 1,
    subTotal: 150000,
    shippingFee: 0,
    discountAmount: 0,
    totalAmount: 150000,
    recipientName: 'Nguyễn Văn A',
    recipientPhone: '0901234567',
    shippingAddress: '123 Lê Lợi, Q1, TP.HCM',
    createdAt: '2026-12-21T08:00:00Z',
    items: [
      {
        id: 1,
        productId: 10,
        productName: 'Sữa tươi Vinamilk',
        productSku: 'SUA-001',
        quantity: 2,
        unitPrice: 75000,
        subTotal: 150000,
      },
    ],
    payment: {
      id: 99,
      method: method as unknown as OrderDto['payment'] extends undefined ? never : NonNullable<OrderDto['payment']>['method'],
      status: status as unknown as NonNullable<OrderDto['payment']>['status'],
      amount: 150000,
    },
    allowedActions: [],
  }) as unknown as OrderDto;

describe('Numeric enum handling across Order & Payment views (F-NEW-2)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('OrderSuccessPage renders VietQR and Vietnamese method label for numeric BankTransfer (4) Pending (1)', async () => {
    server.use(
      http.get('http://localhost:5075/api/orders/42', () =>
        HttpResponse.json(makeNumericOrder(4, 1))
      ),
      http.get('http://localhost:5075/api/store-settings', () =>
        HttpResponse.json({
          storeName: 'StockFlow',
          bankCode: 'VCB',
          bankName: 'Vietcombank',
          bankAccount: '1234567890',
          bankOwner: 'STOCKFLOW',
        })
      )
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/order-success/42']}>
            <Routes>
              <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Quét Mã VietQR Thanh Toán Nhanh/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Chuyển khoản ngân hàng/i)).toBeInTheDocument();
  });

  it('ShippingLabelPrintModal prints COD amount for numeric method 1 & status 1, and 0 đ when Paid (2)', () => {
    const codPending = makeNumericOrder(1, 1);
    const { rerender } = render(
      <ShippingLabelPrintModal visible={true} order={codPending} onClose={vi.fn()} />
    );

    expect(screen.getByText(/150[.,]000 đ/)).toBeInTheDocument();
    expect(screen.queryByText(/Đã thanh toán trước/i)).not.toBeInTheDocument();

    const codPaid = makeNumericOrder(1, 2);
    rerender(<ShippingLabelPrintModal visible={true} order={codPaid} onClose={vi.fn()} />);
    expect(screen.getByText('0 đ')).toBeInTheDocument();
    expect(screen.getByText(/Đã thanh toán trước/i)).toBeInTheDocument();
  });

  it('PaymentHistoryTimeline renders Vietnamese labels for numeric eventType/status', async () => {
    server.use(
      http.get('http://localhost:5075/api/admin/payments/99/history', () =>
        HttpResponse.json([
          {
            id: 1,
            paymentId: 99,
            eventType: 2,
            previousStatus: 1,
            newStatus: 2,
            amount: 150000,
            provider: 'BankTransfer',
            occurredAt: '2026-12-21T08:05:00Z',
          },
        ])
      )
    );

    render(
      <Provider store={store}>
        <PaymentHistoryTimeline paymentId={99} />
      </Provider>
    );

    expect(await screen.findByText(/Thanh toán thành công/i)).toBeInTheDocument();
    expect(screen.queryByText(/^2$/)).not.toBeInTheDocument();
  });
});
