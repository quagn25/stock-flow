import { api } from '../../store/api';
import type { 
  CustomerProfile, 
  UpdateCustomerProfileRequest, 
  CustomerAddress, 
  CreateCustomerAddressRequest, 
  UpdateCustomerAddressRequest 
} from './types';

export const customerApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getMyProfile: builder.query<CustomerProfile, void>({
      query: () => '/customers/me',
      providesTags: ['Customer'],
    }),
    updateMyProfile: builder.mutation<void, UpdateCustomerProfileRequest>({
      query: (body) => ({
        url: '/customers/me',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Customer'],
    }),
    getMyAddresses: builder.query<CustomerAddress[], void>({
      query: () => '/customers/me/addresses',
      providesTags: ['Customer'],
    }),
    createAddress: builder.mutation<CustomerAddress, CreateCustomerAddressRequest>({
      query: (body) => ({
        url: '/customers/me/addresses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Customer'],
    }),
    updateAddress: builder.mutation<void, { id: number; data: UpdateCustomerAddressRequest }>({
      query: ({ id, data }) => ({
        url: `/customers/me/addresses/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Customer'],
    }),
    deleteAddress: builder.mutation<void, number>({
      query: (id) => ({
        url: `/customers/me/addresses/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Customer'],
    }),
    setDefaultAddress: builder.mutation<void, number>({
      query: (id) => ({
        url: `/customers/me/addresses/${id}/default`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Customer'],
    }),
  }),
});

export const {
  useGetMyProfileQuery,
  useUpdateMyProfileMutation,
  useGetMyAddressesQuery,
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} = customerApi;
