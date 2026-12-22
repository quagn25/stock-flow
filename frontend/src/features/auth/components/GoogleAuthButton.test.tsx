import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { api } from '../../../store/api';
import authReducer from '../authSlice';
import cartReducer from '../../cart/cartSlice';
import wishlistReducer from '../../wishlist/wishlistSlice';
import { ThemeProvider } from '../../../context/ThemeContext';
import { GoogleAuthButton } from './GoogleAuthButton';

vi.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess }: { onSuccess: (res: { credential?: string }) => void }) => (
    <button type="button" onClick={() => onSuccess({ credential: 'google-id-token-123' })}>
      Mock Google Login
    </button>
  ),
}));

function makeStore() {
  return configureStore({
    reducer: {
      [api.reducerPath]: api.reducer,
      auth: authReducer,
      cart: cartReducer,
      wishlist: wishlistReducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
}

describe('GoogleAuthButton', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    localStorage.clear();
  });

  it('shows disabled notice when VITE_GOOGLE_CLIENT_ID is missing or placeholder', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'your-google-client-id.apps.googleusercontent.com');
    const store = makeStore();

    render(
      <Provider store={store}>
        <ThemeProvider>
          <GoogleAuthButton onSuccess={vi.fn()} onError={vi.fn()} />
        </ThemeProvider>
      </Provider>
    );

    const btn = screen.getByRole('button', { name: /Đăng nhập với Google/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('title', 'Chưa cấu hình VITE_GOOGLE_CLIENT_ID');
  });

  it('posts idToken to /api/auth/google, stores credentials, and calls onSuccess', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '123456789-real.apps.googleusercontent.com');
    let sentBody: Record<string, unknown> | null = null;
    server.use(
      http.post('http://localhost:5075/api/auth/google', async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          accessToken: 'jwt-from-google',
          expiresAt: '2026-12-22T22:00:00Z',
          userId: 'u-google-1',
          email: 'user@gmail.com',
          fullName: 'Google User',
          roles: ['Customer'],
        });
      })
    );

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const store = makeStore();

    render(
      <Provider store={store}>
        <ThemeProvider>
          <GoogleAuthButton getRememberMe={() => true} onSuccess={onSuccess} onError={onError} />
        </ThemeProvider>
      </Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mock Google Login' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(['Customer']));
    expect(sentBody).toEqual({ idToken: 'google-id-token-123', rememberMe: true });
    expect(store.getState().auth.accessToken).toBe('jwt-from-google');
    expect(onError).not.toHaveBeenCalled();
  });

  it('forwards backend error description via onError when Google login fails', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '123456789-real.apps.googleusercontent.com');
    server.use(
      http.post('http://localhost:5075/api/auth/google', () =>
        HttpResponse.json(
          { code: 'Auth.EmailNotVerified', description: 'Email tài khoản Google chưa được xác minh.' },
          { status: 401 }
        )
      )
    );

    const onSuccess = vi.fn();
    const onError = vi.fn();
    const store = makeStore();

    render(
      <Provider store={store}>
        <ThemeProvider>
          <GoogleAuthButton onSuccess={onSuccess} onError={onError} />
        </ThemeProvider>
      </Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mock Google Login' }));

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith('Email tài khoản Google chưa được xác minh.')
    );
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
