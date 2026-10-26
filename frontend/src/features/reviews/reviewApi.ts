import { api } from '../../store/api';
import type {
  AdminReviewQuery,
  AdminReviewPagedResult,
  ProductReviewsResultDto,
  CreateProductReviewRequest,
  ReviewStatus,
} from './types';

export const reviewApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProductReviews: builder.query<ProductReviewsResultDto, number>({
      query: (productId) => `/Products/${productId}/reviews`,
      providesTags: (_result, _error, productId) => [{ type: 'Review', id: productId }, 'Review'],
    }),
    submitProductReview: builder.mutation<void, { productId: number; data: CreateProductReviewRequest }>({
      query: ({ productId, data }) => ({
        url: `/Products/${productId}/reviews`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: 'Review', id: productId },
        'Review',
      ],
    }),
    getAdminReviews: builder.query<AdminReviewPagedResult, AdminReviewQuery>({
      query: (params) => {
        const queryParts: string[] = [];
        if (params.productId) queryParts.push(`productId=${params.productId}`);
        if (params.status) queryParts.push(`status=${params.status}`);
        if (params.rating) queryParts.push(`rating=${params.rating}`);
        if (params.pageNumber) queryParts.push(`pageNumber=${params.pageNumber}`);
        if (params.pageSize) queryParts.push(`pageSize=${params.pageSize}`);

        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return `/admin/reviews${qs}`;
      },
      providesTags: ['Review'],
    }),
    updateReviewStatus: builder.mutation<void, { id: number; status: ReviewStatus }>({
      query: ({ id, status }) => ({
        url: `/admin/reviews/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Review'],
    }),
    deleteReview: builder.mutation<void, number>({
      query: (id) => ({
        url: `/admin/reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Review'],
    }),
  }),
});

export const {
  useGetProductReviewsQuery,
  useSubmitProductReviewMutation,
  useGetAdminReviewsQuery,
  useUpdateReviewStatusMutation,
  useDeleteReviewMutation,
} = reviewApi;
