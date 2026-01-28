/**
 * constants.ts - Application Constants
 * 
 * Central place for all app-wide constants.
 * This prevents magic strings scattered throughout the codebase.
 */

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002';
export const API_VERSION = 'v1';
export const API_URL = `${API_BASE_URL}/api/${API_VERSION}`;

// Authentication
export const ACCESS_TOKEN_KEY = 'skillforge_access_token';
export const REFRESH_TOKEN_KEY = 'skillforge_refresh_token';
export const USER_KEY = 'skillforge_user';

// User Roles
export const ROLES = {
  SEEKER: 'seeker',
  PROVIDER: 'provider',
  ADMIN: 'admin',
} as const;

export type UserRole = typeof ROLES[keyof typeof ROLES];

// User Roles array for dropdowns
export const USER_ROLES = [
  { value: 'seeker', label: 'Seeker' },
  { value: 'provider', label: 'Provider' },
  { value: 'admin', label: 'Admin' },
] as const;

// Route Paths - centralized route definitions
export const ROUTES = {
  // Public routes
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  
  // Public project routes
  PROJECTS: '/projects',
  PROJECT_DETAIL: '/projects/:id',
  
  // Public profile routes
  PUBLIC_PROFILE: '/profile/:id',
  
  // Protected routes - Seeker
  SEEKER_DASHBOARD: '/seeker/dashboard',
  SEEKER_PROJECTS: '/seeker/projects',
  SEEKER_APPLICATIONS: '/seeker/applications',
  SEEKER_APPLICATION_DETAIL: '/seeker/applications/:id',
  SEEKER_PROFILE: '/seeker/profile',
  
  // Protected routes - Provider
  PROVIDER_DASHBOARD: '/provider/dashboard',
  PROVIDER_PROJECTS: '/provider/projects',
  PROVIDER_PROJECT_NEW: '/provider/projects/new',
  PROVIDER_PROJECT_EDIT: '/provider/projects/:id/edit',
  PROVIDER_PROJECT_APPLICATIONS: '/provider/projects/:id/applications',
  PROVIDER_APPLICATIONS: '/provider/applications',
  PROVIDER_PROFILE: '/provider/profile',
  
  // Protected routes - Admin
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_USERS: '/admin/users',
  ADMIN_PROJECTS: '/admin/projects',
} as const;

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10;
export const DEFAULT_PAGE = 1;

// Theme
export const THEME_KEY = 'skillforge_theme';
export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const;

// Project Categories (must match backend)
export const PROJECT_CATEGORIES = {
  web_development: 'Web Development',
  mobile_development: 'Mobile Development',
  ui_ux_design: 'UI/UX Design',
  data_science: 'Data Science',
  devops: 'DevOps',
  content_writing: 'Content Writing',
  video_editing: 'Video Editing',
  marketing: 'Marketing',
  product_management: 'Product Management',
} as const;

// Project Statuses
export const PROJECT_STATUSES = {
  draft: { label: 'Draft', color: 'gray' },
  pending_review: { label: 'Pending Review', color: 'yellow' },
  approved: { label: 'Approved', color: 'blue' },
  open: { label: 'Open', color: 'green' },
  in_progress: { label: 'In Progress', color: 'purple' },
  completed: { label: 'Completed', color: 'emerald' },
  cancelled: { label: 'Cancelled', color: 'red' },
} as const;

// User Tiers object
export const USER_TIERS_MAP = {
  seedling: { label: 'Seedling', color: 'green', description: 'New user' },
  growing: { label: 'Growing', color: 'blue', description: 'Some experience' },
  established: { label: 'Established', color: 'purple', description: 'Trusted user' },
  star: { label: 'Star', color: 'yellow', description: 'Top performer' },
} as const;

// User Tiers array for dropdowns
export const USER_TIERS = [
  { value: 'seedling', label: 'Seedling' },
  { value: 'growing', label: 'Growing' },
  { value: 'established', label: 'Established' },
  { value: 'star', label: 'Star' },
] as const;

// Application Statuses
export const APPLICATION_STATUSES = {
  pending: { label: 'Pending', color: 'yellow', description: 'Awaiting review' },
  reviewed: { label: 'Reviewed', color: 'blue', description: 'Under consideration' },
  trial: { label: 'Trial Task', color: 'purple', description: 'Trial assigned' },
  accepted: { label: 'Accepted', color: 'green', description: 'Selected for project' },
  rejected: { label: 'Rejected', color: 'red', description: 'Not selected' },
  withdrawn: { label: 'Withdrawn', color: 'gray', description: 'You withdrew' },
} as const;


