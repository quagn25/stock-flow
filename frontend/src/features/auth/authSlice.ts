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
  sessionInitialized: boolean;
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

// Bảo mật: không bao giờ lưu accessToken hoặc refreshToken trong localStorage.
// Dọn sạch token cũ nếu từng tồn tại từ phiên bản trước.
localStorage.removeItem('accessToken');
localStorage.removeItem('refreshToken');

const storedUser = getStoredUser();

const initialState: AuthState = {
  user: storedUser,
  accessToken: null, // Chỉ lưu trong memory (Redux state) để giảm rủi ro XSS
  refreshToken: null, // Refresh token nằm độc quyền trong HttpOnly Cookie
  isAuthenticated: Boolean(storedUser),
  sessionInitialized: !storedUser, // Nếu có user hint, bootstrap sẽ gọi refresh-token để khôi phục accessToken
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
      state.sessionInitialized = true;
      localStorage.setItem('user', JSON.stringify(user));
      // Đảm bảo không còn token nào trong localStorage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    },
    setUserProfile: (state, { payload }: PayloadAction<AuthUser>) => {
      state.user = payload;
      localStorage.setItem('user', JSON.stringify(payload));
    },
    markSessionInitialized: (state) => {
      state.sessionInitialized = true;
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.sessionInitialized = true;
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
  },
});

export const { setCredentials, setUserProfile, markSessionInitialized, logout } = authSlice.actions;

export default authSlice.reducer;
