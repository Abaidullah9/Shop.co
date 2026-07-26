import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

let refreshTokenPromise: Promise<any> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/login') && !originalRequest.url?.includes('/refresh-token')) {
      originalRequest._retry = true;
      
      if (!refreshTokenPromise) {
        refreshTokenPromise = axios.post(`${API_URL}/users/refresh-token`, {}, { withCredentials: true })
          .finally(() => {
            refreshTokenPromise = null;
          });
      }
      
      try {
        await refreshTokenPromise;
        return api(originalRequest);
      } catch (refreshError) {
        // Only redirect to login for protected routes, not public storefront pages
        const path = window.location.pathname;
        const isProtectedRoute = path.startsWith('/profile') || path.startsWith('/admin') || path.startsWith('/checkout');
        if (isProtectedRoute) {
            window.location.href = '/auth/login';
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
