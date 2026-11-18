import { api } from '../../store/api';
import type {
  PaymentDto,
  PaymentEventDto,
  PaymentListQuery,
  PagedList,
  ConfirmCodRequest,
  VerifyBankTransferRequest,
  MarkPaymentFailedRequest,
  RefundPaymentRequest,
  PaymentSummaryDto,
} from './types';

export const paymentApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminPayments: builder.query<PagedList<PaymentDto>, PaymentListQuery>({
      query: (params) => ({
        url: '/admin/payments',
        params,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: 'Payment' as const, id })),
              { type: 'Payment', id: 'LIST' },
            ]
          : [{ type: 'Payment', id: 'LIST' }],
    }),

    getAdminPaymentById: builder.query<PaymentDto, number>({
      query: (id) => `/admin/payments/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Payment', id }],
    }),

    getPaymentHistory: builder.query<PaymentEventDto[], number>({
      query: (id) => `/admin/payments/${id}/history`,
      providesTags: (_result, _error, id) => [{ type: 'PaymentHistory', id }],
    }),

    getPaymentSummary: builder.query<PaymentSummaryDto, void>({
      query: () => '/admin/payments/summary',
      providesTags: [{ type: 'Payment', id: 'SUMMARY' }],
    }),

    confirmCod: builder.mutation<PaymentDto, { id: number; body: ConfirmCodRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/payments/${id}/confirm-cod`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Payment', id },
        { type: 'Payment', id: 'LIST' },
        { type: 'Payment', id: 'SUMMARY' },
        { type: 'PaymentHistory', id },
        'Order',
      ],
    }),

    verifyBankTransfer: builder.mutation<PaymentDto, { id: number; body: VerifyBankTransferRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/payments/${id}/verify-bank-transfer`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Payment', id },
        { type: 'Payment', id: 'LIST' },
        { type: 'Payment', id: 'SUMMARY' },
        { type: 'PaymentHistory', id },
        'Order',
      ],
    }),

    markPaymentFailed: builder.mutation<PaymentDto, { id: number; body: MarkPaymentFailedRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/payments/${id}/mark-failed`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Payment', id },
        { type: 'Payment', id: 'LIST' },
        { type: 'Payment', id: 'SUMMARY' },
        { type: 'PaymentHistory', id },
        'Order',
      ],
    }),

    refundPayment: builder.mutation<PaymentDto, { id: number; body: RefundPaymentRequest }>({
      query: ({ id, body }) => ({
        url: `/admin/payments/${id}/refund`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Payment', id },
        { type: 'Payment', id: 'LIST' },
        { type: 'Payment', id: 'SUMMARY' },
        { type: 'PaymentHistory', id },
        'Order',
      ],
    }),
  }),
});

export const {
  useGetAdminPaymentsQuery,
  useGetAdminPaymentByIdQuery,
  useGetPaymentHistoryQuery,
  useGetPaymentSummaryQuery,
  useConfirmCodMutation,
  useVerifyBankTransferMutation,
  useMarkPaymentFailedMutation,
  useRefundPaymentMutation,
} = paymentApi;
