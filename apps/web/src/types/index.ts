/**
 * types/index.ts - TypeScript Type Definitions
 * 
 * Central location for all shared TypeScript interfaces and types.
 * These types mirror the backend models for type safety.
 */

// ============================================
// User Types
// ============================================

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'seeker' | 'provider' | 'admin';
  tier: 'seedling' | 'growing' | 'established' | 'star';
  email_verified: boolean;
  avatar?: string;
  created_at: string;
  updated_at: string;
  // Nested profiles (optional, loaded when needed)
  profile?: SeekerProfile;
  provider_profile?: ProviderProfile;
}

export interface SeekerProfile {
  id: string;
  user_id: string;
  headline?: string;
  bio?: string;
  location?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  resume_url?: string;
  skills?: string[];
  // Verification
  github_verified: boolean;
  phone_verified: boolean;
  entry_challenge_completed: boolean;
  entry_challenge_score?: number;
  // Scores
  honesty_score: number;
  learning_velocity: number;
  // Stats
  projects_completed: number;
  average_rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_website?: string;
  company_logo?: string;
  description?: string;
  industry?: string;
  company_size?: string;
  // Verification
  verified: boolean;
  deposit_paid: boolean;
  // Stats
  projects_posted: number;
  seekers_hired: number;
  seekers_hired_fulltime: number;
  average_rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
}

// Profile update types
export interface UpdateSeekerProfileData {
  headline?: string;
  bio?: string;
  location?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  skills?: string[];
}

export interface UpdateProviderProfileData {
  company_name: string;
  company_website?: string;
  description?: string;
  industry?: string;
  company_size?: string;
}

// ============================================
// Authentication Types
// ============================================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: 'seeker' | 'provider';
  company_name?: string; // Required for providers
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface TokenPayload {
  user_id: string;
  email: string;
  role: string;
  exp: number;
}

// ============================================
// Project Types (aligned with Go backend)
// ============================================

export type ProjectStatus = 
  | 'draft' 
  | 'pending_review' 
  | 'approved' 
  | 'open' 
  | 'in_progress' 
  | 'completed' 
  | 'cancelled';

export type ProjectCategory = 
  | 'web_development'
  | 'mobile_development'
  | 'ui_ux_design'
  | 'data_science'
  | 'devops'
  | 'content_writing'
  | 'video_editing'
  | 'marketing'
  | 'product_management';

export type UserTier = 'seedling' | 'growing' | 'established' | 'star';

export type UserRole = 'seeker' | 'provider' | 'admin';

export interface Project {
  id: string;
  provider_id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  skills: string[];
  duration_weeks: number;
  hours_per_week: number;
  deliverables: string[];
  learning_outcomes: string[];
  status: ProjectStatus;
  min_tier: UserTier;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  published_at?: string;
  // Nested relations
  provider?: User;
  applications?: Application[];
  applications_count?: number;
}

export interface CreateProjectData {
  title: string;
  description: string;
  category: ProjectCategory;
  skills: string[];
  duration_weeks: number;
  hours_per_week: number;
  deliverables: string[];
  learning_outcomes: string[];
  min_tier?: UserTier;
}

export interface UpdateProjectData extends Partial<CreateProjectData> {}

export interface ProjectFilters {
  category?: ProjectCategory;
  min_tier?: UserTier;
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

// ============================================
// Application Types (aligned with Go backend)
// ============================================

export type ApplicationStatus = 
  | 'pending'    // Submitted, awaiting review
  | 'reviewed'   // Provider has seen it
  | 'trial'      // Trial task assigned
  | 'accepted'   // Selected for project
  | 'rejected'   // Not selected
  | 'withdrawn'; // Seeker withdrew

export interface Application {
  id: string;
  project_id: string;
  seeker_id: string;
  cover_letter?: string;
  portfolio_links?: string[];
  status: ApplicationStatus;
  // Trial task fields
  trial_task_description?: string;
  trial_task_deadline?: string;
  trial_task_submission?: string;
  trial_task_score?: number;
  // Feedback
  rejection_reason?: string;
  // Timestamps
  created_at: string;
  updated_at: string;
  reviewed_at?: string;
  resolved_at?: string;
  // Nested relations
  project?: Project;
  seeker?: User;
}

export interface CreateApplicationData {
  project_id: string;
  cover_letter?: string;
  portfolio_links?: string[];
}

export interface UpdateApplicationStatusData {
  status: ApplicationStatus;
  rejection_reason?: string;
}

export interface ApplicationFilters {
  status?: ApplicationStatus;
  page?: number;
  page_size?: number;
}

// ============================================
// API Response Types
// ============================================

/**
 * Standard API response wrapper from Go backend
 * All API responses follow this format
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
  code?: string;
}

/**
 * API Error response format
 */
export interface ApiError {
  success: false;
  message: string;
  error?: string;
  code?: string;
}

/**
 * Axios error with typed response
 */
export interface ApiErrorResponse {
  response?: {
    data?: ApiError;
    status?: number;
  };
  message: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// ============================================
// UI Types
// ============================================

export type Theme = 'light' | 'dark' | 'system';

export interface NavItem {
  title: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}


