import { API_BASE_URL, authRefreshMutex, clearSessionState } from './api';
import { store } from './index';
import { setCredentials } from '../features/auth/authSlice';
import type { AuthResponse } from '../features/auth/types';

export const fetchWithAuth = async (path: string, init: RequestInit = {}): Promise<Response> => {
  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const doFetch = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: 'include',
    });
  };

  await authRefreshMutex.waitForUnlock();
  const initialToken = store.getState().auth.accessToken;
  let response = await doFetch(initialToken);

  if (response.status === 401) {
    if (!authRefreshMutex.isLocked()) {
      const release = await authRefreshMutex.acquire();
      try {
        const { accessToken } = store.getState().auth;
        if (!accessToken) {
          clearSessionState(store.dispatch);
          return response;
        }
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken, refreshToken: '' }),
        });

        if (refreshRes.ok) {
          const refreshed = (await refreshRes.json()) as AuthResponse;
          store.dispatch(setCredentials(refreshed));
          response = await doFetch(refreshed.accessToken);
        } else {
          clearSessionState(store.dispatch);
        }
      } finally {
        release();
      }
    } else {
      await authRefreshMutex.waitForUnlock();
      const nextToken = store.getState().auth.accessToken;
      if (nextToken) {
        response = await doFetch(nextToken);
      }
    }
  }

  return response;
};

export const downloadFileWithAuth = async (
  path: string,
  fileName: string,
  errorMessage = 'Không thể tải file'
): Promise<void> => {
  const response = await fetchWithAuth(path);
  if (!response.ok) {
    throw new Error(errorMessage);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};
