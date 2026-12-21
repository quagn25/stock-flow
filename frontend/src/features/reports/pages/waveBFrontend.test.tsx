import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { api } from '../../../store/api';
import authReducer from '../../auth/authSlice';
import cartReducer from '../../cart/cartSlice';
import wishlistReducer from '../../wishlist/wishlistSlice';
import { NotificationDrawer } from '../../../components/NotificationDrawer';
import { ThemeProvider } from '../../../context/ThemeContext';
import XntReportPage from './XntReportPage';

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

function makeStore() {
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
        user: { userId: 'u1', email: 'admin@stockflow.vn', fullName: 'Admin', roles: ['Admin'] },
        accessToken: 'fake-token',
        refreshToken: null,
        isAuthenticated: true,
      },
    },
  });
}

describe('Wave B Frontend security & accuracy fixes', () => {
  it('NotificationDrawer blocks unsafe external/protocol-relative resourceUrl navigation', async () => {
    navigateMock.mockClear();
    server.use(
      http.get('http://localhost:5075/api/Notifications', () =>
        HttpResponse.json({
          items: [
            {
              id: 1,
              title: 'External link',
              message: 'Click me',
              isRead: true,
              type: 'System',
              resourceUrl: 'https://evil.example.com/phish',
              createdAt: '2026-12-21T00:00:00Z',
            },
            {
              id: 2,
              title: 'Protocol relative',
              message: 'Click me too',
              isRead: true,
              type: 'System',
              resourceUrl: '//evil.example.com/phish',
              createdAt: '2026-12-21T00:00:00Z',
            },
          ],
          totalCount: 2,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 1,
        })
      )
    );

    const store = makeStore();
    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <NotificationDrawer open={true} onClose={vi.fn()} />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    const extItem = await screen.findByText('External link');
    fireEvent.click(extItem);
    const protoItem = await screen.findByText('Protocol relative');
    fireEvent.click(protoItem);

    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('XntReportPage shows warning instead of "Cân bằng 100%" when totals do not balance', async () => {
    server.use(
      http.get('http://localhost:5075/api/reports/xnt-summary', () =>
        HttpResponse.json({
          fromDate: '2026-12-01T00:00:00Z',
          toDate: '2026-12-21T00:00:00Z',
          totalProducts: 1,
          totalBeginningQuantity: 10,
          totalBeginningValue: 100000,
          totalInflowQuantity: 5,
          totalInflowValue: 50000,
          totalOutflowQuantity: 3,
          totalOutflowValue: 30000,
          totalOutflowRevenue: 45000,
          totalEndingQuantity: 9, // Expected 10 + 5 - 3 = 12
          totalEndingValue: 90000,
          totalGrossProfit: 15000,
          averageProfitMargin: 33.3,
          items: [],
        })
      ),
      http.get('http://localhost:5075/api/categories', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/Categories', () => HttpResponse.json([]))
    );

    const store = makeStore();
    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <XntReportPage />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText(/Cân bằng 100%/)).not.toBeInTheDocument();
      expect(screen.getByText(/Lệch số liệu/i)).toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);
});
