import { api } from '../../store/api';
import type { CategoryDto, CreateCategoryRequest, UpdateCategoryRequest } from './types';

export const categoryApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query<CategoryDto[], void>({
      query: () => '/api/Categories',
      providesTags: ['Category'],
    }),
    getCategoryById: builder.query<CategoryDto, number>({
      query: (id) => `/api/Categories/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Category', id }],
    }),
    createCategory: builder.mutation<CategoryDto, CreateCategoryRequest>({
      query: (data) => ({
        url: '/api/Categories',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Category'],
    }),
    updateCategory: builder.mutation<void, { id: number; data: UpdateCategoryRequest }>({
      query: ({ id, data }) => ({
        url: `/api/Categories/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Category'],
    }),
    toggleCategoryStatus: builder.mutation<void, number>({
      query: (id) => ({
        url: `/api/Categories/${id}/status`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Category'],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetCategoryByIdQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useToggleCategoryStatusMutation,
} = categoryApi;
