import { api } from '../../../store/api';
import type {
  AdminUserDetail,
  AdminUserListItem,
  AdminUserListQuery,
  PagedList,
  UpdateAdminUserProfileRequest,
} from './types';

export const adminUsersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAdminUsers: builder.query<PagedList<AdminUserListItem>, AdminUserListQuery>({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params.search?.trim()) searchParams.set('search', params.search.trim());
        if (params.role) searchParams.set('role', params.role);
        if (params.isActive !== undefined) searchParams.set('isActive', String(params.isActive));
        searchParams.set('page', String(params.page ?? 1));
        searchParams.set('pageSize', String(params.pageSize ?? 20));
        if (params.sortBy) searchParams.set('sortBy', params.sortBy);
        if (params.sortDirection) searchParams.set('sortDirection', params.sortDirection);

        return `/admin/users?${searchParams.toString()}`;
      },
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: 'AdminUser' as const, id })),
              { type: 'AdminUser' as const, id: 'LIST' },
            ]
          : [{ type: 'AdminUser' as const, id: 'LIST' }],
    }),

    getAdminUserById: builder.query<AdminUserDetail, string>({
      query: (id) => `/admin/users/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'AdminUser', id }],
    }),

    updateAdminUserProfile: builder.mutation<
      AdminUserDetail,
      { id: string; body: UpdateAdminUserProfileRequest }
    >({
      query: ({ id, body }) => ({
        url: `/admin/users/${id}/profile`,
        method: 'PATCH',
        body,
      }),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data: updatedUser } = await queryFulfilled;
          dispatch(
            adminUsersApi.util.updateQueryData('getAdminUserById', id, () => updatedUser)
          );
        } catch {
          // Keep existing cache intact on error
        }
      },
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'AdminUser', id },
        { type: 'AdminUser', id: 'LIST' },
        'AdminUser',
        'Customer',
      ],
    }),
  }),
});

export const {
  useGetAdminUsersQuery,
  useGetAdminUserByIdQuery,
  useUpdateAdminUserProfileMutation,
} = adminUsersApi;
