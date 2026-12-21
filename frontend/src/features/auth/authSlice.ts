import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse } from './types';

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  roles: string[];
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const getStoredUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.userId && Array.isArray(parsed.roles)) {
      return parsed as AuthUser;
    }
    return null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

const storedUser = getStoredUser();
const storedToken = localStorage.getItem('accessToken');
// Ngăn ngừa zombie state: Nếu có token nhưng mất user (hoặc ngược lại) -> dọn sạch để không bị kẹt
const isValidSession = Boolean(storedToken && storedUser);
if (!isValidSession && (storedToken || storedUser)) {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
}

const initialState: AuthState = {
  user: isValidSession ? storedUser : null,
  accessToken: isValidSession ? storedToken : null,
  refreshToken: null, // Bảo mật: Refresh token được lưu an toàn trong HttpOnly Cookie
  isAuthenticated: isValidSession,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      { payload }: PayloadAction<AuthResponse>
    ) => {
      const user: AuthUser = {
        userId: payload.userId,
        email: payload.email,
        fullName: payload.fullName,
        roles: payload.roles || [],
      };
      state.user = user;
      state.accessToken = payload.accessToken;
      state.refreshToken = null; // Refresh token được lưu độc quyền trong HttpOnly cookie
      state.isAuthenticated = true;
      localStorage.setItem('accessToken', payload.accessToken);
      localStorage.setItem('user', JSON.stringify(user));
      // Xóa hoàn toàn khỏi localStorage nếu từng tồn tại
      localStorage.removeItem('refreshToken');
    },
    setUserProfile: (state, { payload }: PayloadAction<AuthUser>) => {
      state.user = payload;
      localStorage.setItem('user', JSON.stringify(payload));
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
  },
});

export const { setCredentials, setUserProfile, logout } = authSlice.actions;

export default authSlice.reducer;
