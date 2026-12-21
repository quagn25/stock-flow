import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { ThemeProvider } from '../../../context/ThemeContext';
import { VietQrModal } from './VietQrModal';

describe('VietQrModal (HIGH-3)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('regenerates transferContent each time VietQrModal reopens', async () => {
    server.use(
      http.get('http://localhost:5075/api/store-settings', () =>
        HttpResponse.json({
          storeName: 'StockFlow Mini Mart',
          bankCode: 'VCB',
          bankName: 'Vietcombank',
          bankAccount: '1234567890',
          bankOwner: 'STOCKFLOW',
        })
      )
    );

    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(1700000111111);

    const { rerender } = render(
      <Provider store={store}>
        <ThemeProvider>
          <VietQrModal
            visible={true}
            amount={50000}
            onConfirm={vi.fn()}
            onCancel={vi.fn()}
            loading={false}
          />
        </ThemeProvider>
      </Provider>
    );

    expect(await screen.findByText('POS 111111')).toBeInTheDocument();

    rerender(
      <Provider store={store}>
        <ThemeProvider>
          <VietQrModal
            visible={false}
            amount={50000}
            onConfirm={vi.fn()}
            onCancel={vi.fn()}
            loading={false}
          />
        </ThemeProvider>
      </Provider>
    );

    nowSpy.mockReturnValue(1700000222222);

    rerender(
      <Provider store={store}>
        <ThemeProvider>
          <VietQrModal
            visible={true}
            amount={75000}
            onConfirm={vi.fn()}
            onCancel={vi.fn()}
            loading={false}
          />
        </ThemeProvider>
      </Provider>
    );

    expect(await screen.findByText('POS 222222')).toBeInTheDocument();
    nowSpy.mockRestore();
  });

  it('disables confirm button when bankAccount is empty', async () => {
    server.use(
      http.get('http://localhost:5075/api/store-settings', () =>
        HttpResponse.json({
          storeName: 'StockFlow Mini Mart',
          bankCode: '',
          bankName: '',
          bankAccount: '',
          bankOwner: '',
        })
      )
    );

    const onConfirm = vi.fn();
    render(
      <Provider store={store}>
        <ThemeProvider>
          <VietQrModal
            visible={true}
            amount={50000}
            onConfirm={onConfirm}
            onCancel={vi.fn()}
            loading={false}
          />
        </ThemeProvider>
      </Provider>
    );

    const confirmBtn = await screen.findByRole('button', { name: /Xác nhận đã nhận đủ tiền/i });
    expect(confirmBtn).toBeDisabled();
    fireEvent.click(confirmBtn);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
