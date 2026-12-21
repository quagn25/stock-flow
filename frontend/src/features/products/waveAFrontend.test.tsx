import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { api } from '../../store/api';
import authReducer from '../auth/authSlice';
import cartReducer from '../cart/cartSlice';
import wishlistReducer from '../wishlist/wishlistSlice';
import ProductForm from './components/ProductForm';
import MarkPaymentFailedModal from '../payments/components/MarkPaymentFailedModal';
import { InventoryList } from '../inventory/components/InventoryList';
import { LowStockAlert } from '../inventory/components/LowStockAlert';
import { InventoryDetailDrawer } from '../inventory/components/InventoryDetailDrawer';
import { InventoryTransactionList } from '../inventory/components/InventoryTransactionList';
import { PurchaseOrderManagementPage } from '../purchaseOrders/pages/PurchaseOrderManagementPage';
import { PurchaseOrderStatus } from '../purchaseOrders/types';

function makeStore(roles: string[] = ['Admin']) {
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
        user: { userId: 'u1', email: 'test@stockflow.vn', fullName: 'Tester', roles },
        accessToken: 'fake-token',
        refreshToken: null,
        isAuthenticated: true,
        isLoading: false,
      },
    },
  });
}

describe('Wave A Frontend bug fixes', () => {
  it('ProductForm retains imageUrl, unit, and barcode when editing a product', async () => {
    let sentBody: Record<string, unknown> | null = null;
    server.use(
      http.get('http://localhost:5075/api/categories', () =>
        HttpResponse.json([{ id: 1, name: 'Đồ uống', isActive: true }])
      ),
      http.put('http://localhost:5075/api/products/10', async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: 10 });
      })
    );

    const store = makeStore(['Admin']);
    render(
      <Provider store={store}>
        <ProductForm
          visible={true}
          onCancel={vi.fn()}
          editingProduct={{
            id: 10,
            sku: 'SP-010',
            name: 'Sữa tươi',
            description: 'Mô tả cũ',
            costPrice: 10000,
            sellingPrice: 15000,
            categoryId: 1,
            categoryName: 'Đồ uống',
            isActive: true,
            createdAt: '2026-12-01T00:00:00Z',
            imageUrl: 'https://cdn.example.com/milk.png',
            unit: 'Hộp',
            barcode: '8931234567890',
          }}
        />
      </Provider>
    );

    const nameInput = await screen.findByPlaceholderText('Nhập tên sản phẩm');
    fireEvent.change(nameInput, { target: { value: 'Sữa tươi ít đường' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu/i }));

    await waitFor(() => expect(sentBody).not.toBeNull(), { timeout: 10000 });
    expect(sentBody!.name).toBe('Sữa tươi ít đường');
    expect(sentBody!.imageUrl).toBe('https://cdn.example.com/milk.png');
    expect(sentBody!.unit).toBe('Hộp');
    expect(sentBody!.barcode).toBe('8931234567890');
  }, 15000);

  it('MarkPaymentFailedModal renders Vietnamese payment method label instead of numeric enum', () => {
    const store = makeStore(['Admin']);
    render(
      <Provider store={store}>
        <MarkPaymentFailedModal
          open={true}
          onClose={vi.fn()}
          payment={{
            id: 7,
            orderId: 99,
            orderCode: 'ORD-099',
            customerName: 'Nguyễn Văn A',
            method: 4 as unknown as 'BankTransfer',
            status: 1 as unknown as 'Pending',
            amount: 120000,
            createdAt: '2026-12-21T00:00:00Z',
            allowedActions: [],
          }}
        />
      </Provider>
    );

    const methodRow = screen.getByText(/Phương thức:/).closest('p')!;
    expect(methodRow.textContent).toMatch(/Chuyển khoản/i);
    expect(methodRow.textContent).not.toMatch(/4/);
  });

  it('Inventory views render productSKU and createdByUserName from exact backend DTOs', async () => {
    server.use(
      http.get('http://localhost:5075/api/inventory', () =>
        HttpResponse.json({
          items: [
            {
              productId: 1,
              productSKU: 'SKU-BACKEND-01',
              productName: 'Gạo ST25',
              quantity: 3,
              reservedQuantity: 0,
              availableQuantity: 3,
              minimumStock: 5,
              isLowStock: true,
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 10,
          totalPages: 1,
        })
      ),
      http.get('http://localhost:5075/api/inventory/alerts/low-stock', () =>
        HttpResponse.json({
          items: [
            {
              productId: 1,
              productSKU: 'SKU-LOW-01',
              productName: 'Đường cát',
              quantity: 1,
              minimumStock: 5,
              isLowStock: true,
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 5,
          totalPages: 1,
        })
      ),
      http.get('http://localhost:5075/api/inventory/1', () =>
        HttpResponse.json({
          productId: 1,
          productSKU: 'SKU-DETAIL-01',
          productName: 'Gạo ST25',
          quantity: 3,
          minimumStock: 5,
          isLowStock: true,
        })
      ),
      http.get('http://localhost:5075/api/inventory/transactions', () =>
        HttpResponse.json({
          items: [
            {
              id: 11,
              productId: 1,
              productSKU: 'SKU-TX-01',
              productName: 'Gạo ST25',
              type: 2,
              typeName: 'Sale',
              quantityChange: -2,
              quantityAfter: 3,
              createdAt: '2026-12-21T00:00:00Z',
              createdByUserId: 'u1',
              createdByUserName: 'Nguyen Admin',
              orderId: 5,
              purchaseOrderId: null,
              note: 'Bán hàng',
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 10,
          totalPages: 1,
        })
      )
    );

    const store = makeStore(['Admin']);
    render(
      <Provider store={store}>
        <InventoryList />
        <LowStockAlert />
        <InventoryDetailDrawer productId={1} visible={true} onClose={vi.fn()} />
        <InventoryTransactionList />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('SKU-BACKEND-01')).toBeInTheDocument();
      expect(screen.getByText(/SKU-LOW-01/)).toBeInTheDocument();
      expect(screen.getByText(/SKU-DETAIL-01/)).toBeInTheDocument();
      expect(screen.getByText('Nguyen Admin')).toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);

  it('PurchaseOrderManagementPage opens Draft PO read-only for Staff and hides TotalAmount column', async () => {
    server.use(
      http.get('http://localhost:5075/api/PurchaseOrders', () =>
        HttpResponse.json([
          {
            id: 21,
            poCode: 'PO-STAFF-DRAFT',
            supplierId: 1,
            supplierName: 'NCC A',
            status: PurchaseOrderStatus.Draft,
            totalAmount: 0,
            createdAt: '2026-12-21T00:00:00Z',
            items: [{ productId: 1, sku: 'SP-1', productName: 'SP 1', quantity: 5, unitCost: 0, subTotal: 0 }],
          },
        ])
      ),
      http.get('http://localhost:5075/api/suppliers', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Suppliers', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/products', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Products', () => HttpResponse.json([]))
    );

    const store = makeStore(['Staff']);
    render(
      <Provider store={store}>
        <MemoryRouter>
          <PurchaseOrderManagementPage />
        </MemoryRouter>
      </Provider>
    );

    const codeLink = await screen.findByText('PO-STAFF-DRAFT');
    expect(screen.queryByText('Tổng tiền')).not.toBeInTheDocument();

    fireEvent.click(codeLink);

    await waitFor(() => {
      expect(screen.getByText('Chi tiết Đơn hàng')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Lưu Nháp/i })).not.toBeInTheDocument();
  }, 15000);
});
