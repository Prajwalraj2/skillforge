/**
 * api.ts - Axios API Client Configuration
 * 
 * Central Axios instance with request/response interceptors.
 * 
 * Features:
 * - Automatically attaches JWT token to requests
 * - Handles 401 errors with token refresh
 * - Logs out user if refresh fails
 */

import axios from 'axios';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/config/constants';

// Type for request config with retry flag
type RequestConfig = AxiosRequestConfig & { _retry?: boolean };

// ============================================
// Create Axios Instance
// ============================================

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds
});

// ============================================
// Request Interceptor
// ============================================

// Flag to prevent multiple refresh attempts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

/**
 * Request Interceptor
 * Attaches the access token to every request if available
 */
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage (Zustand persists here)
    const authStorage = localStorage.getItem('skillforge-auth');
    
    if (authStorage) {
      try {
        const { state } = JSON.parse(authStorage);
        const token = state?.accessToken;
        
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch {
        // Invalid JSON, ignore
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================
// Response Interceptor
// ============================================

/**
 * Response Interceptor
 * Handles 401 errors by attempting to refresh the token
 * If refresh fails, logs out the user
 */
api.interceptors.response.use(
  (response) => {
    // Successful response, return as-is
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as RequestConfig;

    // If no config or error is not 401 or request already retried, reject
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Don't try to refresh if this IS the refresh request
    if (originalRequest.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    // Don't try to refresh for login/register endpoints
    if (
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register')
    ) {
      return Promise.reject(error);
    }

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token: string) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(api(originalRequest));
          },
          reject: (err: Error) => {
            reject(err);
          },
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Get refresh token from localStorage
      const authStorage = localStorage.getItem('skillforge-auth');
      
      if (!authStorage) {
        throw new Error('No auth storage');
      }

      const { state } = JSON.parse(authStorage);
      const refreshToken = state?.refreshToken;

      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      // Call refresh endpoint
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
        refresh_token: refreshToken,
      });

      const { access_token, refresh_token: newRefreshToken } = response.data.data;

      // Update tokens in localStorage
      const newState = {
        ...state,
        accessToken: access_token,
        refreshToken: newRefreshToken,
      };
      
      localStorage.setItem(
        'skillforge-auth',
        JSON.stringify({ state: newState, version: 0 })
      );

      // Process queued requests
      processQueue(null, access_token);

      // Retry original request with new token
      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
      }
      return api(originalRequest);

    } catch (refreshError) {
      // Refresh failed, clear auth and redirect to login
      processQueue(refreshError as Error, null);
      
      // Clear localStorage
      localStorage.removeItem('skillforge-auth');
      
      // Redirect to login (will be handled by app)
      window.location.href = '/login';
      
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;

