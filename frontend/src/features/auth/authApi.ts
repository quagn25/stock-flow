import { api } from '../../store/api';
import type { AuthResponse, ChangePasswordRequest, LoginRequest, RegisterRequest } from './types';

export interface CurrentUserResponse {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  phoneNumber?: string;
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (data) => ({
        url: '/auth/register',
        method: 'POST',
        body: data,
      }),
    }),
    logout: builder.mutation<{ message: string }, { refreshToken?: string | null } | void>({
      query: (data) => ({
        url: '/auth/logout',
        method: 'POST',
        body: data || {},
      }),
    }),
    forgotPassword: builder.mutation<{ message: string; token?: string }, { email: string }>({
      query: (data) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: data,
      }),
    }),
    resetPassword: builder.mutation<{ message: string }, { email: string; token: string; newPassword: string; confirmPassword?: string }>({
      query: (data) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: data,
      }),
    }),
    googleLogin: builder.mutation<AuthResponse, { idToken: string; rememberMe?: boolean }>({
      query: (data) => ({
        url: '/auth/google',
        method: 'POST',
        body: data,
      }),
    }),
    getMe: builder.query<CurrentUserResponse, void>({
      query: () => '/auth/me',
      providesTags: ['CurrentUser'],
    }),
    changePassword: builder.mutation<{ message: string }, ChangePasswordRequest>({
      query: (data) => ({
        url: '/auth/change-password',
        method: 'POST',
        body: data,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGoogleLoginMutation,
  useGetMeQuery,
  useChangePasswordMutation,
} = authApi;
