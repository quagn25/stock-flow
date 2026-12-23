import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Mutex } from 'async-mutex';
import type { RootState } from './index';
import { setCredentials, logout } from '../features/auth/authSlice';
import { clearCart } from '../features/cart/cartSlice';
import { clearWishlist } from '../features/wishlist/wishlistSlice';
import type { AuthResponse } from '../features/auth/types';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5075/api';

// Mutex to serialize and prevent race condition during token refresh
export const authRefreshMutex = new Mutex();

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/google',
  '/auth/refresh-token',
  '/auth/change-password',
  '/auth/forgot-password',
  '/auth/reset-password',
];

const shouldSkipRefresh = (args: string | FetchArgs): boolean => {
  const url = typeof args === 'string' ? args : args.url;
  const normalized = url.toLowerCase();
  return AUTH_SKIP_REFRESH_PATHS.some((p) => normalized.includes(p));
};

export const clearSessionState = (dispatch: (action: unknown) => unknown) => {
  dispatch(logout());
  dispatch(clearCart());
  dispatch(clearWishlist());
  dispatch(api.util.resetApiState());
};

const baseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include', // Cho phép gửi và nhận HttpOnly cookies
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  apiCtx,
  extraOptions
) => {
  // Wait until the mutex is available without locking it
  await authRefreshMutex.waitForUnlock();
  let result = await baseQuery(args, apiCtx, extraOptions);

  if (result.error && result.error.status === 401 && !shouldSkipRefresh(args)) {
    // Check if another request has already acquired the mutex to refresh the token
    if (!authRefreshMutex.isLocked()) {
      const release = await authRefreshMutex.acquire();
      try {
        const state = apiCtx.getState() as RootState;
        const accessToken = state.auth.accessToken ?? '';
        const shouldAttemptRefresh = Boolean(accessToken || state.auth.isAuthenticated);

        if (shouldAttemptRefresh) {
          const refreshResult = await baseQuery(
            {
              url: '/auth/refresh-token',
              method: 'POST',
              body: { accessToken, refreshToken: '' },
            },
            apiCtx,
            extraOptions
          );

          if (refreshResult.data) {
            apiCtx.dispatch(setCredentials(refreshResult.data as AuthResponse));
            // Retry the initial query with the fresh token
            result = await baseQuery(args, apiCtx, extraOptions);
          } else {
            clearSessionState(apiCtx.dispatch);
          }
        } else {
          clearSessionState(apiCtx.dispatch);
        }
      } finally {
        release();
      }
    } else {
      // Another request is actively refreshing the token; wait for it to finish then retry only if session is still active
      await authRefreshMutex.waitForUnlock();
      if ((apiCtx.getState() as RootState).auth.accessToken) {
        result = await baseQuery(args, apiCtx, extraOptions);
      }
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Category', 'Product', 'Supplier', 'PurchaseOrder', 'Customer', 'Inventory', 'InventoryTransaction', 'Order', 'Payment', 'PaymentHistory', 'Notification', 'Review', 'Coupon', 'CurrentUser', 'StoreSettings', 'Staff', 'AdminUser'],
  endpoints: () => ({}),
});
