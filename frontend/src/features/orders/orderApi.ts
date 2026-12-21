import { api } from '../../store/api';
import type { CreateOrderRequest, OrderDto, OrderListQuery, PagedList, UpdateShippingDetailsRequest } from './types';
import { toPaymentMethodCode } from './orderEnums';

export const orderApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminOrders: builder.query<PagedList<OrderDto>, OrderListQuery>({
      query: (params) => ({
        url: '/admin/orders',
        params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: 'Order' as const, id })),
              { type: 'Order', id: 'LIST' },
            ]
          : [{ type: 'Order', id: 'LIST' }],
    }),
    getAdminOrderById: builder.query<OrderDto, number>({
      query: (id) => `/admin/orders/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Order', id }],
    }),
    confirmOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/admin/orders/${id}/confirm`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        'Order',
        'Inventory',
        'InventoryTransaction',
      ],
    }),
    startProcessingOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/admin/orders/${id}/processing`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Order', id }, 'Order'],
    }),
    shipOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/admin/orders/${id}/shipped`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Order', id }, 'Order'],
    }),
    completeOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/admin/orders/${id}/complete`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Order', id }, 'Order'],
    }),
    cancelOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/admin/orders/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        'Order',
        'Inventory',
        'InventoryTransaction',
      ],
    }),
    updateShippingDetails: builder.mutation<OrderDto, { id: number; data: UpdateShippingDetailsRequest }>({
      query: ({ id, data }) => ({
        url: `/admin/orders/${id}/shipping`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Order', id }, 'Order'],
    }),
    createOrder: builder.mutation<OrderDto, CreateOrderRequest>({
      query: (data) => ({
        url: '/orders',
        method: 'POST',
        body: {
          ...data,
          paymentMethod: toPaymentMethodCode(data.paymentMethod),
        },
      }),
      invalidatesTags: ['Order', 'Inventory', 'Coupon'],
    }),
    getMyOrders: builder.query<PagedList<OrderDto>, OrderListQuery>({
      query: (params) => ({
        url: '/orders',
        params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: 'Order' as const, id })),
              { type: 'Order', id: 'LIST' },
            ]
          : [{ type: 'Order', id: 'LIST' }],
    }),
    getMyOrderById: builder.query<OrderDto, number>({
      query: (id) => `/orders/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Order', id }],
    }),
    cancelMyOrder: builder.mutation<OrderDto, number>({
      query: (id) => ({
        url: `/orders/${id}/cancel`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Order', id },
        'Order',
        'Inventory',
        'InventoryTransaction',
      ],
    }),
  }),
});

export const {
  useGetAdminOrdersQuery,
  useGetAdminOrderByIdQuery,
  useConfirmOrderMutation,
  useStartProcessingOrderMutation,
  useShipOrderMutation,
  useCompleteOrderMutation,
  useCancelOrderMutation,
  useUpdateShippingDetailsMutation,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetMyOrderByIdQuery,
  useCancelMyOrderMutation,
} = orderApi;
