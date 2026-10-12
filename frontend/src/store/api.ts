import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { RootState } from './index';
import { setCredentials, logout } from '../features/auth/authSlice';
import type { AuthResponse } from '../features/auth/types';

const baseQuery = fetchBaseQuery({
  baseUrl: 'http://localhost:5075/api',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // try to get a new token
    const state = api.getState() as RootState;
    const refreshToken = state.auth.refreshToken;
    const accessToken = state.auth.accessToken;

    if (refreshToken && accessToken) {
      const refreshResult = await baseQuery(
        {
          url: '/auth/refresh-token',
          method: 'POST',
          body: { accessToken, refreshToken },
        },
        api,
        extraOptions
      );

      if (refreshResult.data) {
        // store the new token
        api.dispatch(setCredentials(refreshResult.data as AuthResponse));
        // retry the initial query
        result = await baseQuery(args, api, extraOptions);
      } else {
        api.dispatch(logout());
      }
    } else {
      api.dispatch(logout());
    }
  }
  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Category', 'Product', 'Supplier', 'PurchaseOrder', 'Customer', 'Inventory', 'InventoryTransaction', 'Order', 'Payment', 'PaymentHistory'],
  endpoints: () => ({}),
});
