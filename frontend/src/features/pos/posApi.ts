import { api } from '../../store/api';
import type { PosCheckoutRequest, PosCheckoutResponseDto } from './types';

export const posApi = api.injectEndpoints({
  endpoints: (builder) => ({
    posCheckout: builder.mutation<PosCheckoutResponseDto, PosCheckoutRequest>({
      query: (data) => ({
        url: '/pos/checkout',
        method: 'POST',
        headers: data.idempotencyKey ? { 'Idempotency-Key': data.idempotencyKey } : undefined,
        body: {
          ...data,
          // Map string payment method to backend enum representation if needed
          paymentMethod: data.paymentMethod === 'BankTransfer' ? 4 : 5,
        },
      }),
      invalidatesTags: [
        'Product',
        'Inventory',
        'InventoryTransaction',
        'Order',
        'Payment',
        'PaymentHistory',
      ],
    }),
  }),
});

export const { usePosCheckoutMutation } = posApi;
