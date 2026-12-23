import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { message } from 'antd';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { store } from '../../store';
import { ThemeProvider } from '../../context/ThemeContext';
import VerifyBankTransferModal from './components/VerifyBankTransferModal';
import RefundPaymentModal from './components/RefundPaymentModal';
import PaymentHistoryTimeline from './components/PaymentHistoryTimeline';
import CouponFormModal from '../coupons/components/CouponFormModal';
import { OrderSuccessPage } from '../orders/pages/OrderSuccessPage';
import { XntReportPage } from '../reports/pages/XntReportPage';
import type { PaymentDto } from './types';

const samplePayment: PaymentDto = {
  id: 11,
  orderId: 22,
  orderCode: 'ORD-22',
  customerName: 'Nguyễn Văn A',
  method: 'BankTransfer',
  status: 'Pending',
  amount: 250000,
  createdAt: '2026-12-21T00:00:00Z',
  allowedActions: ['verify-bank-transfer', 'refund'],
};

describe('Phase 4 Frontend bug fixes (F-NEW-12,13,15,17,18,19)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('VerifyBankTransferModal prefills receivedAmount again after Cancel & reopen (F-NEW-12)', async () => {
    const { rerender } = render(
      <Provider store={store}>
        <VerifyBankTransferModal payment={samplePayment} open={true} onClose={vi.fn()} />
      </Provider>
    );

    const cancelBtn = screen.getByRole('button', { name: /Hủy/i });
    fireEvent.click(cancelBtn);

    rerender(
      <Provider store={store}>
        <VerifyBankTransferModal payment={samplePayment} open={false} onClose={vi.fn()} />
      </Provider>
    );
    rerender(
      <Provider store={store}>
        <VerifyBankTransferModal payment={samplePayment} open={true} onClose={vi.fn()} />
      </Provider>
    );

    await waitFor(() => {
      const inputs = Array.from(document.querySelectorAll('input'));
      expect(inputs.some((i) => i.value.replace(/[^0-9]/g, '') === '250000')).toBe(true);
    });
  }, 15000);

  it('RefundPaymentModal does not pop API error toast when form validation fails (F-NEW-13)', async () => {
    const errSpy = vi.spyOn(message, 'error').mockImplementation(() => (() => {}) as never);
    render(
      <Provider store={store}>
        <RefundPaymentModal payment={{ ...samplePayment, status: 'Paid' }} open={true} onClose={vi.fn()} />
      </Provider>
    );

    const okBtn = screen.getByRole('button', { name: /Xác nhận hoàn tiền/i });
    fireEvent.click(okBtn);

    await new Promise((r) => setTimeout(r, 150));
    expect(errSpy).not.toHaveBeenCalled();
  });

  it('PaymentHistoryTimeline shows error Alert when API fails instead of empty state (F-NEW-17)', async () => {
    server.use(
      http.get('http://localhost:5075/api/admin/payments/77/history', () =>
        HttpResponse.json({ message: 'Server error' }, { status: 500 })
      )
    );

    render(
      <Provider store={store}>
        <PaymentHistoryTimeline paymentId={77} />
      </Provider>
    );

    expect(await screen.findByText(/Không thể tải lịch sử giao dịch/i)).toBeInTheDocument();
  });

  it('OrderSuccessPage does not request /api/orders/NaN for invalid id param (F-NEW-18)', async () => {
    let calledNaN = false;
    server.use(
      http.get('http://localhost:5075/api/orders/NaN', () => {
        calledNaN = true;
        return HttpResponse.json({}, { status: 400 });
      }),
      http.get('http://localhost:5075/api/store-settings', () => HttpResponse.json({}))
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/order-success/abc']}>
            <Routes>
              <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    await new Promise((r) => setTimeout(r, 150));
    expect(calledNaN).toBe(false);
  });

  it('CouponFormModal preserves endDate when editing an end-date-only coupon (F-NEW-15)', async () => {
    let putBody: Record<string, unknown> | null = null;
    server.use(
      http.put('http://localhost:5075/api/admin/coupons/3', async ({ request }) => {
        putBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: 3, ...putBody });
      })
    );

    render(
      <Provider store={store}>
        <CouponFormModal
          open={true}
          onCancel={vi.fn()}
          couponToEdit={{
            id: 3,
            code: 'ENDONLY',
            description: 'Test',
            discountType: 2,
            discountValue: 10000,
            startDate: undefined,
            endDate: '2026-12-31T00:00:00.000Z',
            timesUsed: 0,
            isActive: true,
            createdAt: '2026-12-01T00:00:00Z',
          }}
        />
      </Provider>
    );

    const saveBtn = await screen.findByRole('button', { name: /Lưu|Cập nhật/i });
    fireEvent.click(saveBtn);

    await waitFor(() => expect(putBody).not.toBeNull());
    expect(putBody?.['endDate']).toBeTruthy();
  }, 15000);

  it('XntReportPage print CSS overrides display:none on print header/footer blocks (F-NEW-19)', async () => {
    server.use(
      http.get('http://localhost:5075/api/Categories', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/reports/xnt-summary', () =>
        HttpResponse.json({
          items: [],
          totalProducts: 0,
          totalBeginningQuantity: 0,
          totalBeginningValue: 0,
          totalInflowQuantity: 0,
          totalInflowValue: 0,
          totalOutflowQuantity: 0,
          totalOutflowValue: 0,
          totalOutflowRevenue: 0,
          totalEndingQuantity: 0,
          totalEndingValue: 0,
          totalGrossProfit: 0,
          averageProfitMargin: 0,
        })
      )
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <XntReportPage />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    const fs = await import('node:fs');
    const path = await import('node:path');
    const printCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/features/reports/pages/XntReportPage.print.css'),
      'utf8'
    );
    expect(printCss).toContain('.print-header-block');
    expect(printCss).toContain('display: block !important');
    expect(document.querySelector('style[dangerouslysetinnerhtml]')).toBeNull();
  }, 15000);
});
