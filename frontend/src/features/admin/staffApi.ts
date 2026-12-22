import { api } from '../../store/api';

export interface StaffAccount {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  isActive: boolean;
  isLockedOut: boolean;
  roles: string[];
}

export interface CreateStaffRequest {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string | null;
}

export const staffApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getStaffAccounts: builder.query<StaffAccount[], void>({
      query: () => '/admin/staff',
      providesTags: ['Staff'],
    }),
    createStaffAccount: builder.mutation<StaffAccount, CreateStaffRequest>({
      query: (body) => ({
        url: '/admin/staff',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Staff'],
    }),
  }),
});

export const { useGetStaffAccountsQuery, useCreateStaffAccountMutation } = staffApi;
