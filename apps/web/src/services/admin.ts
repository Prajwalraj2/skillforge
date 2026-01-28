/**
 * admin.ts - Admin API Service
 * 
 * Contains all admin-related API calls for user and project management.
 * Maps to Go backend endpoints in /api/v1/admin/*
 */

import api from './api';
import type { User, Project, UserRole, UserTier } from '@/types';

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

// Normalized results for components
interface UsersListResult {
  users: User[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

interface ProjectsListResult {
  projects: Project[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Filter types
interface UsersFilters {
  role?: UserRole;
  tier?: UserTier;
  search?: string;
  page?: number;
  page_size?: number;
}

interface ProjectsFilters {
  status?: string;
  page?: number;
  page_size?: number;
}

// Update request types
interface UpdateRoleRequest {
  role: UserRole;
}

interface UpdateTierRequest {
  tier: UserTier;
}

interface RejectProjectRequest {
  reason?: string;
}

// ============================================
// Admin Service
// ============================================

export const adminService = {
  // ==========================================
  // User Management
  // ==========================================

  /**
   * List all users (admin only)
   * GET /api/v1/admin/users
   */
  listUsers: async (filters?: UsersFilters): Promise<UsersListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.role) params.append('role', filters.role);
    if (filters?.tier) params.append('tier', filters.tier);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/admin/users${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<User[]>>(url);
    
    return {
      users: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },

  /**
   * Update user role (admin only)
   * PUT /api/v1/admin/users/:id/role
   */
  updateUserRole: async (userId: string, data: UpdateRoleRequest): Promise<User> => {
    const response = await api.put<BackendResponse<User>>(
      `/api/v1/admin/users/${userId}/role`,
      data
    );
    return response.data.data;
  },

  /**
   * Update user tier (admin only)
   * PUT /api/v1/admin/users/:id/tier
   */
  updateUserTier: async (userId: string, data: UpdateTierRequest): Promise<User> => {
    const response = await api.put<BackendResponse<User>>(
      `/api/v1/admin/users/${userId}/tier`,
      data
    );
    return response.data.data;
  },

  // ==========================================
  // Project Moderation
  // ==========================================

  /**
   * List pending projects for moderation (admin only)
   * GET /api/v1/admin/projects/pending
   */
  listPendingProjects: async (filters?: ProjectsFilters): Promise<ProjectsListResult> => {
    const params = new URLSearchParams();
    
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.page_size) params.append('page_size', String(filters.page_size));
    
    const queryString = params.toString();
    const url = `/api/v1/admin/projects/pending${queryString ? `?${queryString}` : ''}`;
    
    const response = await api.get<BackendResponse<Project[]>>(url);
    
    return {
      projects: response.data.data || [],
      total: response.data.meta?.total || 0,
      page: response.data.meta?.page || 1,
      page_size: response.data.meta?.per_page || 20,
      total_pages: response.data.meta?.total_pages || 1,
    };
  },

  /**
   * Approve a project (admin only)
   * POST /api/v1/admin/projects/:id/approve
   */
  approveProject: async (projectId: string): Promise<Project> => {
    const response = await api.post<BackendResponse<Project>>(
      `/api/v1/admin/projects/${projectId}/approve`
    );
    return response.data.data;
  },

  /**
   * Reject a project (admin only)
   * POST /api/v1/admin/projects/:id/reject
   */
  rejectProject: async (projectId: string, data?: RejectProjectRequest): Promise<Project> => {
    const response = await api.post<BackendResponse<Project>>(
      `/api/v1/admin/projects/${projectId}/reject`,
      data
    );
    return response.data.data;
  },

  // ==========================================
  // Dashboard Stats
  // ==========================================

  /**
   * Get admin dashboard statistics
   * This aggregates data from multiple endpoints
   */
  getDashboardStats: async (): Promise<{
    totalUsers: number;
    totalProjects: number;
    pendingProjects: number;
    usersByRole: { seekers: number; providers: number; admins: number };
  }> => {
    try {
      // Fetch users and pending projects in parallel
      const [usersResult, pendingResult] = await Promise.all([
        adminService.listUsers({ page_size: 1 }), // Just need total
        adminService.listPendingProjects({ page_size: 1 }),
      ]);

      // For role breakdown, we'd need to fetch more data or have a dedicated endpoint
      // For now, we'll estimate based on what we have
      return {
        totalUsers: usersResult.total,
        totalProjects: 0, // Would need another endpoint
        pendingProjects: pendingResult.total,
        usersByRole: {
          seekers: 0,
          providers: 0,
          admins: 0,
        },
      };
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      return {
        totalUsers: 0,
        totalProjects: 0,
        pendingProjects: 0,
        usersByRole: { seekers: 0, providers: 0, admins: 0 },
      };
    }
  },
};

export default adminService;

