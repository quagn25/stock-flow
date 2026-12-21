import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { store } from '../../store';
import { api } from '../../store/api';
import { setCredentials } from './authSlice';
import { addToCart, applyCoupon } from '../cart/cartSlice';
import { addToWishlist } from '../wishlist/wishlistSlice';
import type { ProductDto } from '../products/types';

const sampleProduct: ProductDto = {
  id: 1,
  sku: 'SUA-001',
  name: 'Sữa tươi Vinamilk',
  sellingPrice: 32000,
  costPrice: 24000,
  categoryId: 1,
  categoryName: 'Sữa',
  unit: 'Hộp',
  isActive: true,
};

const authApiWithTest = api.injectEndpoints({
  endpoints: (builder) => ({
    testProtectedGet: builder.query<{ ok: boolean }, void>({
      query: () => '/test-protected',
    }),
    testChangePassword: builder.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: '/auth/change-password',
        method: 'POST',
        body,
      }),
    }),
  }),
});

describe('Session cleanup & auth reauth guards (CRIT-1, MED-2)', () => {
  beforeEach(() => {
    localStorage.clear();
    store.dispatch(api.util.resetApiState());
  });

  it('clears RTK Query cache, cart, appliedCoupon, wishlist, and localStorage when refresh token fails', async () => {
    server.use(
      http.get('http://localhost:5075/api/test-protected', () =>
        HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
      ),
      http.post('http://localhost:5075/api/auth/refresh-token', () =>
        HttpResponse.json({ message: 'Expired' }, { status: 401 })
      )
    );

    store.dispatch(
      setCredentials({
        userId: 'u-1',
        email: 'admin@stockflow.vn',
        fullName: 'Admin',
        roles: ['Admin'],
        accessToken: 'expired-token',
        refreshToken: 'expired-refresh',
      })
    );
    store.dispatch(
      addToCart({
        item: {
          productId: 1,
          sku: 'SUA-001',
          name: 'Sữa tươi',
          price: 32000,
        },
        quantity: 2,
      })
    );
    store.dispatch(
      applyCoupon({
        code: 'CHAO2026',
        discountAmount: 15000,
        description: 'Giảm 10%',
      })
    );
    store.dispatch(addToWishlist(sampleProduct));

    // Seed an unrelated query in RTK Query cache
    server.use(
      http.get('http://localhost:5075/api/categories', () => HttpResponse.json([]))
    );
    await store.dispatch(authApiWithTest.endpoints.testProtectedGet.initiate(undefined, { forceRefetch: true }));

    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().cart.items).toHaveLength(0);
    expect(store.getState().cart.appliedCoupon).toBeNull();
    expect(store.getState().wishlist.items).toHaveLength(0);
    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('stockflow_customer_cart')).toBeNull();
    expect(localStorage.getItem('stockflow_applied_coupon')).toBeNull();
    expect(localStorage.getItem('vegist_wishlist')).toBeNull();
    expect(Object.keys(store.getState().api.queries)).toHaveLength(0);
  });

  it('does NOT call /auth/refresh-token or logout when /auth/change-password returns 401', async () => {
    let refreshCalled = false;
    server.use(
      http.post('http://localhost:5075/api/auth/change-password', () =>
        HttpResponse.json({ message: 'Sai mật khẩu hiện tại' }, { status: 401 })
      ),
      http.post('http://localhost:5075/api/auth/refresh-token', () => {
        refreshCalled = true;
        return HttpResponse.json({ message: 'Should not be called' }, { status: 401 });
      })
    );

    store.dispatch(
      setCredentials({
        userId: 'u-2',
        email: 'staff@stockflow.vn',
        fullName: 'Staff',
        roles: ['Staff'],
        accessToken: 'valid-token',
        refreshToken: 'valid-refresh',
      })
    );

    const res = await store.dispatch(
      authApiWithTest.endpoints.testChangePassword.initiate({
        currentPassword: 'wrong',
        newPassword: 'NewPassword@123',
      })
    );

    expect('error' in res).toBe(true);
    expect(refreshCalled).toBe(false);
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.accessToken).toBe('valid-token');
  });
});
