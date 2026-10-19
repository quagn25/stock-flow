import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse } from './types';

interface AuthState {
  user: {
    userId: string;
    email: string;
    fullName: string;
    roles: string[];
  } | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: localStorage.getItem('accessToken'),
  refreshToken: null, // Bảo mật: Refresh token được lưu an toàn trong HttpOnly Cookie
  isAuthenticated: !!localStorage.getItem('accessToken'),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      { payload }: PayloadAction<AuthResponse>
    ) => {
      state.user = {
        userId: payload.userId,
        email: payload.email,
        fullName: payload.fullName,
        roles: payload.roles,
      };
      state.accessToken = payload.accessToken;
      state.refreshToken = payload.refreshToken || null;
      state.isAuthenticated = true;
      localStorage.setItem('accessToken', payload.accessToken);
      // Xóa hoàn toàn khỏi localStorage nếu từng tồn tại
      localStorage.removeItem('refreshToken');
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
