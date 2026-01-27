/**
 * users.ts - Users/Profile API Service
 * 
 * Contains all user and profile-related API calls.
 * Maps to Go backend endpoints in /api/v1/users/*
 */

import api from './api';
import type { 
  User,
  SeekerProfile,
  ProviderProfile,
  UpdateSeekerProfileData,
  UpdateProviderProfileData
} from '@/types';

// ============================================
// API Response Types
// ============================================

interface BackendResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// ============================================
// Users Service
// ============================================

export const usersService = {
  /**
   * Get public profile of any user
   * GET /api/v1/users/:id
   */
  getPublicProfile: async (userId: string): Promise<User> => {
    const response = await api.get<BackendResponse<User>>(
      `/api/v1/users/${userId}`
    );
    return response.data.data;
  },

  /**
   * Update seeker profile
   * PUT /api/v1/users/profile
   */
  updateSeekerProfile: async (data: UpdateSeekerProfileData): Promise<SeekerProfile> => {
    const response = await api.put<BackendResponse<SeekerProfile>>(
      '/api/v1/users/profile',
      data
    );
    return response.data.data;
  },

  /**
   * Update provider profile
   * PUT /api/v1/users/profile
   */
  updateProviderProfile: async (data: UpdateProviderProfileData): Promise<ProviderProfile> => {
    const response = await api.put<BackendResponse<ProviderProfile>>(
      '/api/v1/users/profile',
      data
    );
    return response.data.data;
  },

  /**
   * Update avatar URL
   * PUT /api/v1/users/avatar
   */
  updateAvatar: async (avatarUrl: string): Promise<void> => {
    await api.put('/api/v1/users/avatar', { avatar_url: avatarUrl });
  },
};

export default usersService;

