import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

const configuredApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '');

if (import.meta.env.PROD && !configuredApiUrl) {
  console.error('[api] VITE_API_URL is not configured in production build.');
}

const API_URL = configuredApiUrl || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_SKIP_REFRESH_PATHS = ['/users/login', '/users/refresh-token', '/users/logout', '/users/reset-password'];

let refreshTokenPromise: Promise<unknown> | null = null;
let isRedirectingToLogin = false;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url || '';
    const shouldSkipRefresh = AUTH_SKIP_REFRESH_PATHS.some((skipPath) => url.includes(skipPath));

    if (error.response?.status === 401 && !originalRequest._retry && !shouldSkipRefresh) {
      originalRequest._retry = true;

      if (!refreshTokenPromise) {
        refreshTokenPromise = axios
          .post(`${API_URL}/users/refresh-token`, {}, { withCredentials: true, timeout: 10000 })
          .finally(() => {
            refreshTokenPromise = null;
          });
      }

      try {
        await refreshTokenPromise;
        return api(originalRequest);
      } catch (refreshError) {
        // Only redirect on authenticated-only routes (/profile, /admin).
        // /checkout is intentionally guest-accessible and must NOT force-redirect.
        const path = window.location.pathname;
        const isProtectedRoute = path.startsWith('/profile') || path.startsWith('/admin');
        if (isProtectedRoute && !isRedirectingToLogin) {
          isRedirectingToLogin = true;
          window.location.href = '/auth/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
