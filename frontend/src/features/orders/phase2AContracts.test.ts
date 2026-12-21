import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { store } from '../../store';
import { productApi } from '../products/productApi';
import { orderApi } from './orderApi';
import { purchaseOrderApi } from '../purchaseOrders/purchaseOrderApi';
import { couponApi } from '../coupons/couponApi';
import { inventoryApi } from '../inventory/inventoryApi';
import { api } from '../../store/api';

describe('Phase 2A API contracts & cache invalidation (F-NEW-1,3,4,7)', () => {
  beforeEach(() => {
    store.dispatch(api.util.resetApiState());
  });

  it('productApi.getProducts sends searchTerm and explicit pageSize (F-NEW-3)', async () => {
    let capturedUrl = '';
    server.use(
      http.get('http://localhost:5075/api/Products', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json([]);
      })
    );

    await store.dispatch(productApi.endpoints.getProducts.initiate({ search: 'sữa', isActive: true }));
    const url = new URL(capturedUrl);
    expect(url.searchParams.get('searchTerm')).toBe('sữa');
    expect(url.searchParams.get('search')).toBeNull();
    expect(Number(url.searchParams.get('pageSize'))).toBeGreaterThanOrEqual(100);
  });

  it('orderApi.createOrder sends numeric paymentMethod enum (F-NEW-1)', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.post('http://localhost:5075/api/orders', async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: 1, orderCode: 'ORD-1' });
      })
    );

    await store.dispatch(
      orderApi.endpoints.createOrder.initiate({
        customerAddressId: 1,
        paymentMethod: 'COD',
        note: 'Giao nhanh',
        items: [{ productId: 1, quantity: 1 }],
      })
    );

    expect(capturedBody?.['paymentMethod']).toBe(1);

    await store.dispatch(
      orderApi.endpoints.createOrder.initiate({
        customerAddressId: 1,
        paymentMethod: 'BankTransfer',
        items: [{ productId: 1, quantity: 1 }],
      })
    );

    expect(capturedBody?.['paymentMethod']).toBe(4);
  });

  it('receivePurchaseOrder invalidates Inventory, InventoryTransaction, and Product tags (F-NEW-7)', async () => {
    let invFetched = 0;
    let txFetched = 0;
    let prodFetched = 0;
    server.use(
      http.get('http://localhost:5075/api/inventory', () => {
        invFetched++;
        return HttpResponse.json({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10, totalPages: 0 });
      }),
      http.get('http://localhost:5075/api/inventory/transactions', () => {
        txFetched++;
        return HttpResponse.json({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10, totalPages: 0 });
      }),
      http.get('http://localhost:5075/api/Products', () => {
        prodFetched++;
        return HttpResponse.json([]);
      }),
      http.post('http://localhost:5075/api/PurchaseOrders/7/receive', () =>
        new HttpResponse(null, { status: 204 })
      )
    );

    const sub1 = store.dispatch(inventoryApi.endpoints.getInventoryList.initiate({ pageIndex: 1, pageSize: 10 } as never));
    const sub2 = store.dispatch(inventoryApi.endpoints.getInventoryTransactions.initiate({ pageNumber: 1, pageSize: 10 }));
    const sub3 = store.dispatch(productApi.endpoints.getProducts.initiate({ isActive: true }));
    await Promise.all([sub1, sub2, sub3]);

    expect(invFetched).toBe(1);
    expect(txFetched).toBe(1);
    expect(prodFetched).toBe(1);

    await store.dispatch(purchaseOrderApi.endpoints.receivePurchaseOrder.initiate(7));
    await new Promise((r) => setTimeout(r, 50));

    expect(invFetched).toBe(2);
    expect(txFetched).toBe(2);
    expect(prodFetched).toBe(2);

    sub1.unsubscribe();
    sub2.unsubscribe();
    sub3.unsubscribe();
  });

  it('couponApi toggleCouponStatus invalidates AVAILABLE coupons cache (F-NEW-7)', async () => {
    let availableFetched = 0;
    server.use(
      http.get('http://localhost:5075/api/coupons/available', () => {
        availableFetched++;
        return HttpResponse.json([]);
      }),
      http.patch('http://localhost:5075/api/admin/coupons/5/toggle-status', () =>
        HttpResponse.json({ success: true, isActive: false })
      )
    );

    const sub = store.dispatch(couponApi.endpoints.getAvailableCoupons.initiate());
    await sub;
    expect(availableFetched).toBe(1);

    await store.dispatch(couponApi.endpoints.toggleCouponStatus.initiate(5));
    await new Promise((r) => setTimeout(r, 50));
    expect(availableFetched).toBe(2);

    sub.unsubscribe();
  });

  it('inventoryApi.getInventoryList sends pageIndex and lowStockOnly params (F-NEW-4)', async () => {
    let capturedUrl = '';
    server.use(
      http.get('http://localhost:5075/api/inventory', ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ items: [], totalCount: 0, pageNumber: 2, pageSize: 10, totalPages: 2 });
      })
    );

    await store.dispatch(
      inventoryApi.endpoints.getInventoryList.initiate({
        pageNumber: 2,
        pageSize: 10,
        onlyLowStock: true,
        searchTerm: 'sua',
      })
    );

    const url = new URL(capturedUrl);
    expect(url.searchParams.get('pageIndex')).toBe('2');
    expect(url.searchParams.get('lowStockOnly')).toBe('true');
    expect(url.searchParams.get('searchTerm')).toBe('sua');
  });
});
