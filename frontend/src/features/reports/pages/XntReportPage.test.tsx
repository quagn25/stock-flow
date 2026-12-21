import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { store } from '../../../store';
import { ThemeProvider } from '../../../context/ThemeContext';
import { setCredentials } from '../../auth/authSlice';
import { XntReportPage } from './XntReportPage';

describe('XntReportPage export (HIGH-2)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
    store.dispatch(
      setCredentials({
        userId: 'admin-1',
        email: 'admin@stockflow.vn',
        fullName: 'Admin',
        roles: ['Admin'],
        accessToken: 'initial-token',
        refreshToken: 'refresh-1',
      })
    );
    window.URL.createObjectURL = vi.fn(() => 'blob:mock');
    window.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('calls configured VITE_API_URL with auth header and credentials and retries after 401 refresh', async () => {
    server.use(
      http.get('http://localhost:5075/api/Categories', () => HttpResponse.json([])),
      http.get('http://localhost:5075/api/reports/xnt-summary', () =>
        HttpResponse.json({
          items: [],
          totalProducts: 0,
          totalBeginningQuantity: 0,
          totalBeginningValue: 0,
          totalInflowQuantity: 0,
          totalInflowValue: 0,
          totalOutflowQuantity: 0,
          totalOutflowValue: 0,
          totalOutflowRevenue: 0,
          totalEndingQuantity: 0,
          totalEndingValue: 0,
          totalGrossProfit: 0,
          averageProfitMargin: 0,
        })
      )
    );

    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/reports/xnt-summary/export-excel')) {
        calls.push({ url, init });
        if (calls.length === 1) {
          return new Response(JSON.stringify({ message: 'Expired' }), { status: 401 });
        }
        return new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
        });
      }
      if (url.includes('/auth/refresh-token')) {
        return new Response(
          JSON.stringify({
            userId: 'admin-1',
            email: 'admin@stockflow.vn',
            fullName: 'Admin',
            roles: ['Admin'],
            accessToken: 'refreshed-token',
            refreshToken: 'refresh-2',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return originalFetch(input, init);
    });
    globalThis.fetch = mockFetch as typeof fetch;

    render(
      <Provider store={store}>
        <ThemeProvider>
          <MemoryRouter>
            <XntReportPage />
          </MemoryRouter>
        </ThemeProvider>
      </Provider>
    );

    const exportBtn = await screen.findByRole('button', { name: /Xuất Excel/i });
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(calls.length).toBeGreaterThanOrEqual(2);
    });

    expect(calls[0].url).toMatch(/^http:\/\/localhost:5075\/api\/reports\/xnt-summary\/export-excel\?/);
    expect(calls[0].init?.credentials).toBe('include');
    const firstHeaders = new Headers(calls[0].init?.headers);
    expect(firstHeaders.get('authorization')).toBe('Bearer initial-token');

    const retryHeaders = new Headers(calls[1].init?.headers);
    expect(retryHeaders.get('authorization')).toBe('Bearer refreshed-token');
  }, 15000);
});
