import { api } from '../../store/api';
import type { CategoryDto, CreateCategoryRequest, UpdateCategoryRequest } from './types';

export const categoryApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query<CategoryDto[], void>({
      query: () => '/Categories',
      providesTags: ['Category'],
    }),
    getCategoryById: builder.query<CategoryDto, number>({
      query: (id) => `/Categories/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Category', id }],
    }),
    createCategory: builder.mutation<CategoryDto, CreateCategoryRequest>({
      query: (data) => ({
        url: '/Categories',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Category'],
    }),
    updateCategory: builder.mutation<void, { id: number; data: UpdateCategoryRequest }>({
      query: ({ id, data }) => ({
        url: `/Categories/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Category'],
    }),
    toggleCategoryStatus: builder.mutation<void, number>({
      query: (id) => ({
        url: `/Categories/${id}/status`,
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
