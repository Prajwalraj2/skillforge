/**
 * applications.ts - Applications API Service
 * 
 * Contains all application-related API calls.
 * Maps to Go backend endpoints in /api/v1/applications/*
 */

import api from './api';
import type { 
  Application, 
  CreateApplicationData, 
  UpdateApplicationStatusData,
  ApplicationFilters
} from '@/types';

// ============================================
// API Response Types
// ============================================

interface BackendResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}

// Normalized result for components
interface ApplicationsListResult {
  applications: Application[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================
// Applications Service
// ============================================

export const applicationsService = {
  /**
   * Apply to a project (seeker)
   * POST /api/v1/applications
   */
  apply: async (data: CreateApplicationData): Promise<Application> => {
    const response = await api.post<BackendResponse<Application>>(
      '/api/v1/applications',
      data
    );
    return response.data.data;
  },

  /**
   * Get seeker's own applications
   * GET /api/v1/applications
   */
  getMyApplications: async (filters?: ApplicationFilters): Promise<ApplicationsListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/applications${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<Application[]>>(url);
    
    return {
      applications: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },

  /**
   * Get single application by ID
   * GET /api/v1/applications/:id
   */
  getById: async (id: string): Promise<Application> => {
    const response = await api.get<BackendResponse<Application>>(
      `/api/v1/applications/${id}`
    );
    return response.data.data;
  },

  /**
   * Withdraw application (seeker)
   * DELETE /api/v1/applications/:id
   */
  withdraw: async (id: string): Promise<void> => {
    await api.delete(`/api/v1/applications/${id}`);
  },

  /**
   * Get applications for a project (provider)
   * GET /api/v1/projects/:projectId/applications
   */
  getProjectApplications: async (
    projectId: string, 
    filters?: ApplicationFilters
  ): Promise<ApplicationsListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/projects/${projectId}/applications${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<Application[]>>(url);
    
    return {
      applications: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },

  /**
   * Update application status (provider)
   * PUT /api/v1/applications/:id/status
   */
  updateStatus: async (
    id: string, 
    data: UpdateApplicationStatusData
  ): Promise<Application> => {
    const response = await api.put<BackendResponse<Application>>(
      `/api/v1/applications/${id}/status`,
      data
    );
    return response.data.data;
  },

  /**
   * Check if user has already applied to a project
   * This is a client-side helper - fetches user's applications and checks
   */
  hasApplied: async (projectId: string): Promise<boolean> => {
    try {
      const result = await applicationsService.getMyApplications();
      return result.applications.some(app => app.project_id === projectId);
    } catch {
      return false;
    }
  },
};

export default applicationsService;

