import { api } from '../../store/api';
import type { 
  InventoryDto, 
  InventoryDetailDto, 
  InventoryTransactionDto,
  PagedList,
  InventoryListQuery,
  InventoryTransactionQuery,
  LowStockQuery,
  AdjustInventoryRequest,
  ManualIssueRequest,
  StocktakeRequest,
  UpdateMinimumStockRequest,
  InventoryBatchDto
} from './types';

export const inventoryApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getInventoryList: builder.query<PagedList<InventoryDto>, InventoryListQuery>({
      query: (params) => ({
        url: '/inventory',
        params,
      }),
      providesTags: ['Inventory'],
    }),
    getInventoryDetail: builder.query<InventoryDetailDto, number>({
      query: (productId) => `/inventory/${productId}`,
      providesTags: (_result, _error, productId) => [{ type: 'Inventory', id: productId }],
    }),
    getInventoryTransactions: builder.query<PagedList<InventoryTransactionDto>, InventoryTransactionQuery>({
      query: (params) => ({
        url: '/inventory/transactions',
        params,
      }),
      providesTags: ['InventoryTransaction'],
    }),
    getLowStockAlerts: builder.query<PagedList<InventoryDto>, LowStockQuery>({
      query: (params) => ({
        url: '/inventory/alerts/low-stock',
        params,
      }),
      providesTags: ['Inventory'],
    }),
    getExpiringBatches: builder.query<InventoryBatchDto[], number | void>({
      query: (days = 30) => `/inventory/batches/expiring?days=${days ?? 30}`,
      providesTags: ['Inventory'],
    }),
    updateMinimumStock: builder.mutation<void, UpdateMinimumStockRequest>({
      query: (body) => ({
        url: `/inventory/${body.productId}/minimum-stock`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { productId }) => [{ type: 'Inventory', id: productId }, 'Inventory'],
    }),
    adjustInventory: builder.mutation<void, AdjustInventoryRequest>({
      query: (body) => ({
        url: '/inventory/adjustments',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Inventory', id: productId }, 
        'Inventory', 
        'InventoryTransaction'
      ],
    }),
    manualIssue: builder.mutation<void, ManualIssueRequest>({
      query: (body) => ({
        url: '/inventory/issues',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Inventory', id: productId }, 
        'Inventory', 
        'InventoryTransaction'
      ],
    }),
    stocktake: builder.mutation<void, StocktakeRequest>({
      query: (body) => ({
        url: '/inventory/stocktakes',
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Inventory', id: productId }, 
        'Inventory', 
        'InventoryTransaction'
      ],
    }),
  }),
});

export const {
  useGetInventoryListQuery,
  useGetInventoryDetailQuery,
  useGetInventoryTransactionsQuery,
  useGetLowStockAlertsQuery,
  useGetExpiringBatchesQuery,
  useUpdateMinimumStockMutation,
  useAdjustInventoryMutation,
  useManualIssueMutation,
  useStocktakeMutation,
} = inventoryApi;

export const downloadInventoryExcel = async (token?: string | null) => {
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5075/api';
  const response = await fetch(`${baseUrl}/Inventory/export-excel`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error('Không thể tải file Excel tồn kho');
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `StockFlow_TonKho_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
