import { api } from '../../store/api';
import type { ProductDto, CreateProductRequest, UpdateProductRequest, ProductListQuery } from './types';

export const productApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<ProductDto[], ProductListQuery>({
      query: (params) => {
        let url = '/api/Products';
        const queryParts = [];
        if (params.search) queryParts.push(`search=${encodeURIComponent(params.search)}`);
        if (params.categoryId) queryParts.push(`categoryId=${params.categoryId}`);
        if (params.isActive !== undefined) queryParts.push(`isActive=${params.isActive}`);
        
        if (queryParts.length > 0) {
          url += '?' + queryParts.join('&');
        }
        return url;
      },
      providesTags: ['Product'],
    }),
    getProductById: builder.query<ProductDto, number>({
      query: (id) => `/api/Products/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
    createProduct: builder.mutation<ProductDto, CreateProductRequest>({
      query: (data) => ({
        url: '/api/Products',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Product'],
    }),
    updateProduct: builder.mutation<void, { id: number; data: UpdateProductRequest }>({
      query: ({ id, data }) => ({
        url: `/api/Products/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Product', id },
        'Product',
      ],
    }),
    toggleProductStatus: builder.mutation<void, number>({
      query: (id) => ({
        url: `/api/Products/${id}/status`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Product', id },
        'Product',
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useToggleProductStatusMutation,
} = productApi;
