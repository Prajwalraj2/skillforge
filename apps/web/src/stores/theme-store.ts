/**
 * theme-store.ts - Theme State Management
 * 
 * Manages dark/light mode with system preference detection.
 * Persists user preference to localStorage.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Theme } from '@/types';

// ============================================
// Types
// ============================================

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Gets the actual theme to apply based on user preference
 * If 'system', checks the OS preference
 */
const getEffectiveTheme = (theme: Theme): 'light' | 'dark' => {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches 
      ? 'dark' 
      : 'light';
  }
  return theme;
};

/**
 * Applies the theme to the document
 * Adds/removes 'dark' class on <html> element
 */
const applyTheme = (theme: Theme) => {
  const effectiveTheme = getEffectiveTheme(theme);
  const root = document.documentElement;
  
  if (effectiveTheme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

// ============================================
// Theme Store
// ============================================

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system', // Default to system preference
      
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
    }),
    {
      name: 'skillforge-theme',
      
      // Apply theme on rehydration (when page loads)
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state.theme);
        }
      },
    }
  )
);

// ============================================
// Initialize Theme on Load
// ============================================

// Listen for system theme changes
if (typeof window !== 'undefined') {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  
  mediaQuery.addEventListener('change', () => {
    const { theme } = useThemeStore.getState();
    if (theme === 'system') {
      applyTheme('system');
    }
  });
}


