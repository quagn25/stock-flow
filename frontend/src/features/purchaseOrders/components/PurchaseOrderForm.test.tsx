import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import PurchaseOrderForm from './PurchaseOrderForm';

describe('PurchaseOrderForm (HIGH-4)', () => {
  it('filters product options by sku or name without throwing', async () => {
    server.use(
      http.get('http://localhost:5075/api/Suppliers', () =>
        HttpResponse.json([{ id: 1, supplierCode: 'NCC1', name: 'Vinamilk Distributor', phone: '0901234567', isActive: true }])
      ),
      http.get('http://localhost:5075/api/Products', () =>
        HttpResponse.json([
          {
            id: 10,
            sku: 'SUA-001',
            name: 'Sữa tươi tiệt trùng',
            sellingPrice: 32000,
            costPrice: 24000,
            categoryId: 1,
            categoryName: 'Sữa',
            unit: 'Hộp',
            isActive: true,
          },
          {
            id: 11,
            sku: 'MI-002',
            name: 'Mì Hảo Hảo',
            sellingPrice: 5000,
            costPrice: 3500,
            categoryId: 2,
            categoryName: 'Thực phẩm khô',
            unit: 'Gói',
            isActive: true,
          },
        ])
      )
    );

    render(
      <Provider store={store}>
        <PurchaseOrderForm visible={true} onCancel={vi.fn()} editingPO={null} />
      </Provider>
    );

    const addBtn = await screen.findByRole('button', { name: /Thêm dòng/i });
    fireEvent.click(addBtn);

    const productSelects = await screen.findAllByRole('combobox');
    // index 0 is Supplier, index 1 is Product inside the added row
    const productSelect = productSelects[1];
    fireEvent.mouseDown(productSelect);
    fireEvent.change(productSelect, { target: { value: 'SUA' } });

    await waitFor(() => {
      expect(screen.getByText(/SUA-001 - Sữa tươi tiệt trùng/i)).toBeInTheDocument();
    });
  }, 15000);
});
