import { api } from '../../store/api';
import type { 
  CustomerSummary,
  CustomerListQuery,
  PagedList
} from './types';

export const customerAdminApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCustomers: builder.query<PagedList<CustomerSummary>, CustomerListQuery>({
      query: (params) => {
        let url = '/admin/customers';
        const queryParts = [];
        if (params.searchTerm) queryParts.push(`searchTerm=${encodeURIComponent(params.searchTerm)}`);
        if (params.pageNumber) queryParts.push(`pageNumber=${params.pageNumber}`);
        if (params.pageSize) queryParts.push(`pageSize=${params.pageSize}`);
        
        if (queryParts.length > 0) {
          url += '?' + queryParts.join('&');
        }
        return url;
      },
      providesTags: ['Customer'],
    }),
    getCustomerById: builder.query<CustomerSummary, number>({
      query: (id) => `/admin/customers/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Customer', id }],
    }),
  }),
});

export const {
  useGetCustomersQuery,
  useGetCustomerByIdQuery,
} = customerAdminApi;
