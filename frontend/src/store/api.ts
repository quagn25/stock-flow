import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Mutex } from 'async-mutex';
import type { RootState } from './index';
import { setCredentials, logout } from '../features/auth/authSlice';
import type { AuthResponse } from '../features/auth/types';

// Mutex to serialize and prevent race condition during token refresh
const mutex = new Mutex();

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5075/api',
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
  api,
  extraOptions
) => {
  // Wait until the mutex is available without locking it
  await mutex.waitForUnlock();
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // Check if another request has already acquired the mutex to refresh the token
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const state = api.getState() as RootState;
        const refreshToken = state.auth.refreshToken;
        const accessToken = state.auth.accessToken;

        if (accessToken) {
          const refreshResult = await baseQuery(
            {
              url: '/auth/refresh-token',
              method: 'POST',
              body: { accessToken, refreshToken: refreshToken || undefined },
            },
            api,
            extraOptions
          );

          if (refreshResult.data) {
            api.dispatch(setCredentials(refreshResult.data as AuthResponse));
            // Retry the initial query with the fresh token
            result = await baseQuery(args, api, extraOptions);
          } else {
            api.dispatch(logout());
          }
        } else {
          api.dispatch(logout());
        }
      } finally {
        release();
      }
    } else {
      // Another request is actively refreshing the token; wait for it to finish then retry
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Category', 'Product', 'Supplier', 'PurchaseOrder', 'Customer', 'Inventory', 'InventoryTransaction', 'Order', 'Payment', 'PaymentHistory', 'Notification', 'Review', 'Coupon', 'CurrentUser', 'StoreSettings'],
  endpoints: () => ({}),
});
