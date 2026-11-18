import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../../test-utils';
import { LowStockAlert } from './LowStockAlert';
import { server } from '../../../mocks/server';
import { http, HttpResponse } from 'msw';

describe('LowStockAlert Component', () => {
  it('renders loading state initially', () => {
    renderWithProviders(<LowStockAlert />);
    // Ant Design's Spin doesn't have an explicit ARIA role by default that is easy to find,
    // but typically we can check for an element with class ant-spin
    const spinElement = document.querySelector('.ant-spin');
    expect(spinElement).toBeInTheDocument();
  });

  it('renders alerts when API returns data', async () => {
    renderWithProviders(<LowStockAlert />);
    
    // Wait for the mock data to be loaded
    await waitFor(() => {
      expect(screen.getByText('Product 1')).toBeInTheDocument();
    });
    
    expect(screen.getByText('SKU: P001 | Tồn: 2 | Min: 5')).toBeInTheDocument();
  });

  it('renders empty state when API returns no items', async () => {
    server.use(
      http.get('http://localhost:5075/api/inventory/alerts/low-stock', () => {
        return HttpResponse.json({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 5,
          totalPages: 0,
        });
      })
    );

    renderWithProviders(<LowStockAlert />);

    await waitFor(() => {
      expect(screen.getByText('Không có sản phẩm nào sắp hết hàng.')).toBeInTheDocument();
    });
  });

  it('renders error state when API fails', async () => {
    server.use(
      http.get('http://localhost:5075/api/inventory/alerts/low-stock', () => {
        return new HttpResponse(null, { status: 500 });
      })
    );

    renderWithProviders(<LowStockAlert />);

    await waitFor(() => {
      expect(screen.getByText('Lỗi khi tải cảnh báo tồn kho')).toBeInTheDocument();
    });
  });
});
