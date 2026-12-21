import { api } from '../../store/api';
import type {
  AvailableCouponDto,
  CouponDto,
  CouponListQuery,
  CreateCouponRequest,
  UpdateCouponRequest,
  ValidateCouponRequest,
  ValidateCouponResponse,
  PagedCouponsResponse,
} from './types';

export const couponApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCoupons: builder.query<PagedCouponsResponse, CouponListQuery | void>({
      query: (params) => ({
        url: '/admin/coupons',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: 'Coupon' as const, id })),
              { type: 'Coupon', id: 'LIST' },
            ]
          : [{ type: 'Coupon', id: 'LIST' }],
    }),

    getCouponById: builder.query<CouponDto, number>({
      query: (id) => `/admin/coupons/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Coupon', id }],
    }),

    createCoupon: builder.mutation<CouponDto, CreateCouponRequest>({
      query: (body) => ({
        url: '/admin/coupons',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Coupon', id: 'LIST' }, { type: 'Coupon', id: 'AVAILABLE' }],
    }),

    updateCoupon: builder.mutation<CouponDto, { id: number; data: UpdateCouponRequest }>({
      query: ({ id, data }) => ({
        url: `/admin/coupons/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Coupon', id },
        { type: 'Coupon', id: 'LIST' },
        { type: 'Coupon', id: 'AVAILABLE' },
      ],
    }),

    deleteCoupon: builder.mutation<{ success: boolean; message: string }, number>({
      query: (id) => ({
        url: `/admin/coupons/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Coupon', id: 'LIST' }, { type: 'Coupon', id: 'AVAILABLE' }],
    }),

    toggleCouponStatus: builder.mutation<{ success: boolean; isActive: boolean }, number>({
      query: (id) => ({
        url: `/admin/coupons/${id}/toggle-status`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Coupon', id },
        { type: 'Coupon', id: 'LIST' },
        { type: 'Coupon', id: 'AVAILABLE' },
      ],
    }),

    getAvailableCoupons: builder.query<AvailableCouponDto[], void>({
      query: () => '/coupons/available',
      providesTags: [{ type: 'Coupon', id: 'AVAILABLE' }],
    }),

    validateCoupon: builder.mutation<ValidateCouponResponse, ValidateCouponRequest>({
      query: (body) => ({
        url: '/coupons/validate',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useGetCouponsQuery,
  useGetCouponByIdQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useToggleCouponStatusMutation,
  useGetAvailableCouponsQuery,
  useValidateCouponMutation,
} = couponApi;
