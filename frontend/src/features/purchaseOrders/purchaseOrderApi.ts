import { api } from '../../store/api';
import type { 
  PurchaseOrderDto, 
  CreatePurchaseOrderDraftRequest, 
  UpdatePurchaseOrderDraftRequest, 
  PurchaseOrderListQuery 
} from './types';

export const purchaseOrderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getPurchaseOrders: builder.query<PurchaseOrderDto[], PurchaseOrderListQuery>({
      query: (params) => {
        let url = '/PurchaseOrders';
        const queryParts = [];
        if (params.searchTerm) queryParts.push(`searchTerm=${encodeURIComponent(params.searchTerm)}`);
        if (params.supplierId) queryParts.push(`supplierId=${params.supplierId}`);
        if (params.status !== undefined) queryParts.push(`status=${params.status}`);
        
        if (queryParts.length > 0) {
          url += '?' + queryParts.join('&');
        }
        return url;
      },
      providesTags: ['PurchaseOrder'],
    }),
    getPurchaseOrderById: builder.query<PurchaseOrderDto, number>({
      query: (id) => `/PurchaseOrders/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'PurchaseOrder', id }],
    }),
    createPurchaseOrderDraft: builder.mutation<PurchaseOrderDto, CreatePurchaseOrderDraftRequest>({
      query: (data) => ({
        url: '/PurchaseOrders',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['PurchaseOrder'],
    }),
    updatePurchaseOrderDraft: builder.mutation<void, { id: number; data: UpdatePurchaseOrderDraftRequest }>({
      query: ({ id, data }) => ({
        url: `/PurchaseOrders/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
      ],
    }),
    confirmPurchaseOrder: builder.mutation<void, number>({
      query: (id) => ({
        url: `/PurchaseOrders/${id}/confirm`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
      ],
    }),
    cancelPurchaseOrder: builder.mutation<void, number>({
      query: (id) => ({
        url: `/PurchaseOrders/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
      ],
    }),
    receivePurchaseOrder: builder.mutation<void, number>({
      query: (id) => ({
        url: `/PurchaseOrders/${id}/receive`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'PurchaseOrder', id },
        'PurchaseOrder',
        'Inventory',
        'InventoryTransaction',
        'Product',
      ],
    }),
  }),
});

export const {
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrderByIdQuery,
  useCreatePurchaseOrderDraftMutation,
  useUpdatePurchaseOrderDraftMutation,
  useConfirmPurchaseOrderMutation,
  useCancelPurchaseOrderMutation,
  useReceivePurchaseOrderMutation,
} = purchaseOrderApi;
