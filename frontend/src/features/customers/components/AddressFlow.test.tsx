import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { ThemeProvider } from '../../../context/ThemeContext';
import { setCredentials } from '../../auth/authSlice';
import { addToCart, setCheckoutOpen } from '../../cart/cartSlice';
import { CheckoutModal } from '../../cart/components/CheckoutModal';
import AddressCard from './AddressCard';
import AddressForm from './AddressForm';

const customerAuth = {
  userId: 'cust-1',
  email: 'quan@stockflow.vn',
  fullName: 'Bùi Văn Quân',
  roles: ['Customer'],
  accessToken: 'tok-cust',
  refreshToken: 'ref-cust',
};

describe('Customer Address Flow (2-level address, validation, draft, prefill)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    store.dispatch(setCredentials(customerAuth));
    server.use(
      http.get('http://localhost:5075/api/customers/me', () =>
        HttpResponse.json({
          id: 1,
          userId: 'cust-1',
          customerCode: 'KH-001',
          fullName: 'Bùi Văn Quân',
          email: 'quan@stockflow.vn',
          phoneNumber: '0386260806',
        })
      ),
      http.get('http://localhost:5075/api/coupons/available', () => HttpResponse.json([]))
    );
  });

  it('AddressCard does not render stray comma when district is empty', () => {
    render(
      <AddressCard
        address={{
          id: 1,
          recipientName: 'Bùi Văn Quân',
          phone: '0386260806',
          addressLine: 'Số 1, đường 396',
          ward: 'Khúc Thừa Dụ',
          district: '',
          province: 'TP. Hà Nội',
          isDefault: true,
        }}
        onEdit={() => {}}
        onDelete={() => {}}
        onSetDefault={() => {}}
        isDeleting={false}
        isSettingDefault={false}
      />
    );

    expect(screen.getByText('Số 1, đường 396')).toBeInTheDocument();
    expect(screen.getByText('Khúc Thừa Dụ, TP. Hà Nội')).toBeInTheDocument();
  });

  it('AddressForm omits Quận/Huyện input and pre-fills customer name and phone', async () => {
    render(
      <Provider store={store}>
        <ThemeProvider>
          <AddressForm
            visible={true}
            onCancel={() => {}}
            editingAddress={null}
          />
        </ThemeProvider>
      </Provider>
    );

    expect(screen.queryByLabelText(/Quận\/Huyện/i)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText(/Tên người nhận/i)).toHaveValue('Bùi Văn Quân');
      expect(screen.getByLabelText(/Số điện thoại/i)).toHaveValue('0386260806');
    });
  });

  it('CheckoutModal saves valid 2-level address with empty district and preserves unfinished draft', async () => {
    let createdPayload: Record<string, unknown> | null = null;
    const addressList: Array<Record<string, unknown>> = [];

    server.use(
      http.get('http://localhost:5075/api/customers/me/addresses', () =>
        HttpResponse.json(addressList)
      ),
      http.post('http://localhost:5075/api/customers/me/addresses', async ({ request }) => {
        createdPayload = (await request.json()) as Record<string, unknown>;
        const saved = { id: 77, ...createdPayload, isDefault: true };
        addressList.push(saved);
        return HttpResponse.json(saved, { status: 201 });
      })
    );

    store.dispatch(
      addToCart({
        item: {
          productId: 1,
          sku: 'SUA-1',
          name: 'Sữa tươi 1L',
          sellingPrice: 35000,
          categoryName: 'Sữa',
        },
        quantity: 2,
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

    const openAddrBtn = await screen.findByRole('button', { name: /Thêm địa chỉ mới/i });
    fireEvent.click(openAddrBtn);

    const addressInput = await screen.findByLabelText(/Địa chỉ cụ thể/i);

    // Fill partially and cancel the address modal (last "Hủy" button) -> draft must persist
    fireEvent.change(addressInput, { target: { value: 'Số 1, đường 396' } });
    const cancelBtns = screen.getAllByRole('button', { name: /^Hủy$/i });
    fireEvent.click(cancelBtns[cancelBtns.length - 1]);

    // Reopen -> unfinished value restored
    fireEvent.click(await screen.findByRole('button', { name: /Thêm địa chỉ mới/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Địa chỉ cụ thể/i)).toHaveValue('Số 1, đường 396');
    });

    // Complete remaining fields and save
    fireEvent.change(screen.getByLabelText(/Phường \/ Xã/i), { target: { value: 'Khúc Thừa Dụ' } });
    fireEvent.change(screen.getByLabelText(/Tỉnh \/ Thành phố/i), { target: { value: 'TP. Hà Nội' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu và chọn địa chỉ này/i }));

    await waitFor(() => {
      expect(createdPayload).not.toBeNull();
    });

    expect(createdPayload).toMatchObject({
      recipientName: 'Bùi Văn Quân',
      phone: '0386260806',
      addressLine: 'Số 1, đường 396',
      ward: 'Khúc Thừa Dụ',
      district: '',
      province: 'TP. Hà Nội',
    });
    expect(sessionStorage.getItem('stockflow_address_draft')).toBeNull();
  });

  it('CheckoutModal shows explicit Vietnamese message when non-Customer receives 403', async () => {
    server.use(
      http.get('http://localhost:5075/api/customers/me/addresses', () =>
        HttpResponse.json([], { status: 403 })
      ),
      http.post('http://localhost:5075/api/customers/me/addresses', () =>
        HttpResponse.json({ title: 'Forbidden' }, { status: 403 })
      )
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

    fireEvent.click(await screen.findByRole('button', { name: /Thêm địa chỉ mới/i }));
    fireEvent.change(await screen.findByLabelText(/Địa chỉ cụ thể/i), {
      target: { value: 'Số 1, đường 396' },
    });
    fireEvent.change(screen.getByLabelText(/Phường \/ Xã/i), { target: { value: 'Khúc Thừa Dụ' } });
    fireEvent.change(screen.getByLabelText(/Tỉnh \/ Thành phố/i), {
      target: { value: 'TP. Hà Nội' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Lưu và chọn địa chỉ này/i }));

    expect(
      await screen.findByText(/Chỉ tài khoản Khách hàng \(Customer\) mới có thể lưu địa chỉ giao hàng/i)
    ).toBeInTheDocument();
  });
});
