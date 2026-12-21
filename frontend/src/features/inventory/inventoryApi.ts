import { api } from '../../store/api';
import { downloadFileWithAuth } from '../../store/authorizedDownload';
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
        params: {
          pageIndex: params.pageIndex ?? params.pageNumber ?? 1,
          pageSize: params.pageSize ?? 10,
          searchTerm: params.searchTerm || undefined,
          lowStockOnly: params.lowStockOnly ?? params.onlyLowStock ?? undefined,
        },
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
        params: {
          pageIndex: params.pageIndex ?? params.pageNumber ?? 1,
          pageSize: params.pageSize ?? 10,
        },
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

export const downloadInventoryExcel = async (_token?: string | null) => {
  void _token;
  await downloadFileWithAuth(
    '/Inventory/export-excel',
    `StockFlow_TonKho_${new Date().toISOString().slice(0, 10)}.xlsx`,
    'Không thể tải file Excel tồn kho'
  );
};
