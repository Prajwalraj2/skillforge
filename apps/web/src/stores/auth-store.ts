/**
 * auth-store.ts - Authentication State Management
 * 
 * Uses Zustand for lightweight, simple state management.
 * Handles user authentication state, tokens, and auth actions.
 * 
 * Why Zustand?
 * - Simple API, no boilerplate like Redux
 * - Built-in persistence support
 * - TypeScript friendly
 * - No providers needed
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from '@/config/constants';

// ============================================
// Types for Auth Store
// ============================================

interface AuthState {
  // State
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

// ============================================
// Auth Store
// ============================================

export const useAuthStore = create<AuthState>()(
  // persist middleware saves state to localStorage
  persist(
    (set) => ({
      // Initial state
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true, // Start true to check for existing session
      
      // Set user data
      setUser: (user) => 
        set({ 
          user, 
          isAuthenticated: !!user 
        }),
      
      // Set tokens (used for token refresh)
      setTokens: (accessToken, refreshToken) =>
        set({ 
          accessToken, 
          refreshToken 
        }),
      
      // Login - sets all auth data at once
      login: (user, accessToken, refreshToken) =>
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        }),
      
      // Logout - clears all auth data
      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        }),
      
      // Set loading state
      setLoading: (isLoading) => 
        set({ isLoading }),
    }),
    {
      // Persist configuration
      name: 'skillforge-auth', // localStorage key
      
      // Only persist these fields (not isLoading)
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// ============================================
// Selectors - for optimized re-renders
// ============================================

// Use these selectors in components to only subscribe to needed data
export const selectUser = (state: AuthState) => state.user;
export const selectIsAuthenticated = (state: AuthState) => state.isAuthenticated;
export const selectIsLoading = (state: AuthState) => state.isLoading;
export const selectAccessToken = (state: AuthState) => state.accessToken;


