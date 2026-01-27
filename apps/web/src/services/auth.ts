/**
 * auth.ts - Authentication API Service
 * 
 * Contains all authentication-related API calls.
 * Maps to Go backend endpoints in /api/v1/auth/*
 */

import api from './api';
import type { 
  User, 
  AuthResponse, 
  LoginCredentials, 
  RegisterData,
  ApiResponse 
} from '@/types';

// ============================================
// API Response Types (matching Go backend)
// ============================================

// Go backend wraps all responses in this format
interface BackendResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
  code?: string;
}

// ============================================
// Auth Service
// ============================================

export const authService = {
  /**
   * Login user
   * POST /api/v1/auth/login
   * 
   * @param credentials - Email and password
   * @returns AuthResponse with tokens and user data
   */
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post<BackendResponse<AuthResponse>>(
      '/api/v1/auth/login',
      credentials
    );
    return response.data.data;
  },

  /**
   * Register new user
   * POST /api/v1/auth/register
   * 
   * @param data - Registration data (name, email, password, role, company_name)
   * @returns AuthResponse with tokens and user data
   */
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<BackendResponse<AuthResponse>>(
      '/api/v1/auth/register',
      data
    );
    return response.data.data;
  },

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   * 
   * @param refreshToken - Current refresh token
   * @returns New AuthResponse with fresh tokens
   */
  refreshToken: async (refreshToken: string): Promise<AuthResponse> => {
    const response = await api.post<BackendResponse<AuthResponse>>(
      '/api/v1/auth/refresh',
      { refresh_token: refreshToken }
    );
    return response.data.data;
  },

  /**
   * Get current authenticated user
   * GET /api/v1/auth/me
   * 
   * @returns Current user data
   */
  getMe: async (): Promise<User> => {
    const response = await api.get<BackendResponse<User>>('/api/v1/auth/me');
    return response.data.data;
  },

  /**
   * Logout user
   * POST /api/v1/auth/logout
   * 
   * Note: In JWT-based auth, this mainly tells the server.
   * Client should also clear local tokens.
   */
  logout: async (): Promise<void> => {
    await api.post('/api/v1/auth/logout');
  },
};

export default authService;

