import { describe, it, expect, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { ThemeProvider } from '../../../context/ThemeContext';
import { FlyToCartProvider } from '../../../context/FlyToCartContext';
import { setCredentials } from '../../auth/authSlice';
import { ShopPage } from './ShopPage';
import { ProductDetailPage } from './ProductDetailPage';

describe('Customer storefront never calls Staff/Admin /inventory endpoints (F-NEW-5)', () => {
  beforeEach(() => {
    store.dispatch(
      setCredentials({
        userId: 'cust-1',
        email: 'kh@stockflow.vn',
        fullName: 'Khách hàng',
        roles: ['Customer'],
        accessToken: 'tok',
        refreshToken: 'ref',
      })
    );
  });

  it('ShopPage does not call /api/inventory when logged in as Customer', async () => {
    let inventoryCalled = false;
    server.use(
      http.get('http://localhost:5075/api/Categories', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Products', () =>
        HttpResponse.json([
          {
            id: 1,
            sku: 'SUA-001',
            name: 'Sữa tươi',
            sellingPrice: 30000,
            costPrice: 0,
            categoryId: 1,
            categoryName: 'Sữa',
            isActive: true,
            createdAt: '2026-12-21T00:00:00Z',
            availableQuantity: 10,
            isInStock: true,
          },
        ])
      ),
      http.get('http://localhost:5075/api/inventory', () => {
        inventoryCalled = true;
        return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
      })
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <FlyToCartProvider>
            <MemoryRouter initialEntries={['/shop']}>
              <ShopPage />
            </MemoryRouter>
          </FlyToCartProvider>
        </ThemeProvider>
      </Provider>
    );

    await waitFor(() => expect(inventoryCalled).toBe(false));
    await new Promise((r) => setTimeout(r, 150));
    expect(inventoryCalled).toBe(false);
  });

  it('ProductDetailPage does not call /api/inventory/:id when logged in as Customer', async () => {
    let inventoryDetailCalled = false;
    server.use(
      http.get('http://localhost:5075/api/Products', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Products/1', () =>
        HttpResponse.json({
          id: 1,
          sku: 'SUA-001',
          name: 'Sữa tươi',
          sellingPrice: 30000,
          costPrice: 0,
          categoryId: 1,
          categoryName: 'Sữa',
          isActive: true,
          createdAt: '2026-12-21T00:00:00Z',
          availableQuantity: 10,
          isInStock: true,
        })
      ),
      http.get('http://localhost:5075/api/Products/1/reviews', () =>
        HttpResponse.json({ reviews: [], summary: { totalReviews: 0, averageRating: 0 } })
      ),
      http.get('http://localhost:5075/api/inventory/1', () => {
        inventoryDetailCalled = true;
        return HttpResponse.json({ message: 'Forbidden' }, { status: 403 });
      })
    );

    render(
      <Provider store={store}>
        <ThemeProvider>
          <FlyToCartProvider>
            <MemoryRouter initialEntries={['/products/1']}>
              <Routes>
                <Route path="/products/:id" element={<ProductDetailPage />} />
              </Routes>
            </MemoryRouter>
          </FlyToCartProvider>
        </ThemeProvider>
      </Provider>
    );

    await new Promise((r) => setTimeout(r, 200));
    expect(inventoryDetailCalled).toBe(false);
  });
});
