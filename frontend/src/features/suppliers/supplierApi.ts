import { api } from '../../store/api';
import type { SupplierDto, CreateSupplierRequest, UpdateSupplierRequest, SupplierListQuery } from './types';

export const supplierApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSuppliers: builder.query<SupplierDto[], SupplierListQuery>({
      query: (params) => {
        let url = '/Suppliers';
        const queryParts = [];
        if (params.searchTerm) queryParts.push(`searchTerm=${encodeURIComponent(params.searchTerm)}`);
        if (params.isActive !== undefined) queryParts.push(`isActive=${params.isActive}`);
        
        if (queryParts.length > 0) {
          url += '?' + queryParts.join('&');
        }
        return url;
      },
      providesTags: ['Supplier'],
    }),
    getSupplierById: builder.query<SupplierDto, number>({
      query: (id) => `/Suppliers/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Supplier', id }],
    }),
    createSupplier: builder.mutation<SupplierDto, CreateSupplierRequest>({
      query: (data) => ({
        url: '/Suppliers',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Supplier'],
    }),
    updateSupplier: builder.mutation<void, { id: number; data: UpdateSupplierRequest }>({
      query: ({ id, data }) => ({
        url: `/Suppliers/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Supplier', id },
        'Supplier',
      ],
    }),
    activateSupplier: builder.mutation<void, number>({
      query: (id) => ({
        url: `/Suppliers/${id}/activate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Supplier', id },
        'Supplier',
      ],
    }),
    deactivateSupplier: builder.mutation<void, number>({
      query: (id) => ({
        url: `/Suppliers/${id}/deactivate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Supplier', id },
        'Supplier',
      ],
    }),
  }),
});

export const {
  useGetSuppliersQuery,
  useGetSupplierByIdQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useActivateSupplierMutation,
  useDeactivateSupplierMutation,
} = supplierApi;
