/**
 * projects.ts - Projects API Service
 * 
 * Contains all project-related API calls.
 * Maps to Go backend endpoints in /api/v1/projects/*
 */

import api from './api';
import type { 
  Project, 
  CreateProjectData, 
  UpdateProjectData,
  ProjectFilters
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

// What we return to components (normalized)
interface ProjectsListResult {
  projects: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================
// Projects Service
// ============================================

export const projectsService = {
  /**
   * Get all projects (public)
   * GET /api/v1/projects
   * 
   * Backend returns: { success, data: Project[], meta: { page, per_page, total } }
   */
  list: async (filters?: ProjectFilters): Promise<ProjectsListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.category) params.append('category', filters.category);
    if (filters?.min_tier) params.append('min_tier', filters.min_tier);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/projects${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<Project[]>>(url);
    
    // Normalize the response - data is array, pagination is in meta
    return {
      projects: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },

  /**
   * Get single project by ID (public)
   * GET /api/v1/projects/:id
   */
  getById: async (id: string): Promise<Project> => {
    const response = await api.get<BackendResponse<Project>>(`/api/v1/projects/${id}`);
    return response.data.data;
  },

  /**
   * Create new project (provider only)
   * POST /api/v1/projects
   */
  create: async (data: CreateProjectData): Promise<Project> => {
    const response = await api.post<BackendResponse<Project>>('/api/v1/projects', data);
    return response.data.data;
  },

  /**
   * Update project (provider only)
   * PUT /api/v1/projects/:id
   */
  update: async (id: string, data: UpdateProjectData): Promise<Project> => {
    const response = await api.put<BackendResponse<Project>>(`/api/v1/projects/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete project (provider only)
   * DELETE /api/v1/projects/:id
   */
  delete: async (id: string): Promise<void> => {
    await api.delete(`/api/v1/projects/${id}`);
  },

  /**
   * Publish project (provider only)
   * POST /api/v1/projects/:id/publish
   */
  publish: async (id: string): Promise<Project> => {
    const response = await api.post<BackendResponse<Project>>(`/api/v1/projects/${id}/publish`);
    return response.data.data;
  },

  /**
   * Get provider's own projects (protected endpoint)
   * GET /api/v1/provider/projects
   */
  getMyProjects: async (filters?: ProjectFilters): Promise<ProjectsListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/provider/projects${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<Project[]>>(url);
    
    // Normalize the response
    return {
      projects: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },
};

export default projectsService;

