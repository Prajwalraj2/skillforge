/**
 * router/index.tsx - React Router Configuration
 * 
 * Defines all application routes with their layouts.
 * Uses React Router v6 with nested layouts pattern.
 * 
 * Route Structure:
 * - / (RootLayout)
 *   ├── / (Home - public)
 *   ├── /projects (ProjectsList - public)
 *   ├── /projects/:id (ProjectDetail - public)
 *   ├── /login, /register (AuthLayout)
 *   ├── /seeker/* (DashboardLayout - protected)
 *   ├── /provider/* (DashboardLayout - protected)
 *   └── /admin/* (DashboardLayout - protected)
 */

import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Layouts
import { RootLayout, AuthLayout, DashboardLayout } from '@/layouts';

// Pages
import { 
  HomePage, 
  NotFoundPage, 
  LoginPage, 
  RegisterPage,
  SeekerDashboard,
  ProviderDashboard,
} from '@/pages';

// Project Pages
import {
  ProjectsList,
  ProjectDetail,
  CreateProject,
  EditProject,
  MyProjects,
} from '@/pages/projects';

// Application Pages
import {
  MyApplications,
  ProjectApplications,
  ProviderAllApplications,
} from '@/pages/applications';

// Profile Pages
import {
  SeekerProfileEdit,
  ProviderProfileEdit,
  PublicProfile,
} from '@/pages/profile';

// Admin Pages
import {
  AdminDashboard,
  AdminUsers,
  AdminProjects,
} from '@/pages/admin';

// Route paths from constants
import { ROUTES } from '@/config/constants';

/**
 * Router Configuration
 * 
 * Using createBrowserRouter for:
 * - Data loading (future feature)
 * - Error boundaries
 * - Nested layouts
 */
const router = createBrowserRouter([
  {
    // Root layout wraps everything
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      // ============================================
      // Public Routes
      // ============================================
      {
        path: ROUTES.HOME,
        element: <HomePage />,
      },
      
      // ============================================
      // Public Project Routes
      // ============================================
      {
        path: ROUTES.PROJECTS,
        element: <ProjectsList />,
      },
      {
        path: ROUTES.PROJECT_DETAIL,
        element: <ProjectDetail />,
      },
      
      // ============================================
      // Public Profile Routes
      // ============================================
      {
        path: ROUTES.PUBLIC_PROFILE,
        element: <PublicProfile />,
      },

      // ============================================
      // Auth Routes (login, register, etc.)
      // ============================================
      {
        element: <AuthLayout />,
        children: [
          {
            path: ROUTES.LOGIN,
            element: <LoginPage />,
          },
          {
            path: ROUTES.REGISTER,
            element: <RegisterPage />,
          },
          {
            path: ROUTES.FORGOT_PASSWORD,
            element: <div className="text-center">Forgot Password (Coming Soon)</div>,
          },
        ],
      },

      // ============================================
      // Seeker Routes (protected)
      // ============================================
      {
        element: <DashboardLayout />,
        children: [
          {
            path: ROUTES.SEEKER_DASHBOARD,
            element: <SeekerDashboard />,
          },
          {
            path: ROUTES.SEEKER_PROJECTS,
            element: <ProjectsList />,
          },
          {
            path: ROUTES.SEEKER_APPLICATIONS,
            element: <MyApplications />,
          },
          {
            path: ROUTES.SEEKER_PROFILE,
            element: <SeekerProfileEdit />,
          },
        ],
      },

      // ============================================
      // Provider Routes (protected)
      // ============================================
      {
        element: <DashboardLayout />,
        children: [
          {
            path: ROUTES.PROVIDER_DASHBOARD,
            element: <ProviderDashboard />,
          },
          {
            path: ROUTES.PROVIDER_PROJECTS,
            element: <MyProjects />,
          },
          {
            path: ROUTES.PROVIDER_PROJECT_NEW,
            element: <CreateProject />,
          },
          {
            path: ROUTES.PROVIDER_PROJECT_EDIT,
            element: <EditProject />,
          },
          {
            path: ROUTES.PROVIDER_PROJECT_APPLICATIONS,
            element: <ProjectApplications />,
          },
          {
            path: ROUTES.PROVIDER_APPLICATIONS,
            element: <ProviderAllApplications />,
          },
          {
            path: ROUTES.PROVIDER_PROFILE,
            element: <ProviderProfileEdit />,
          },
        ],
      },

      // ============================================
      // Admin Routes (protected)
      // ============================================
      {
        element: <DashboardLayout />,
        children: [
          {
            path: ROUTES.ADMIN_DASHBOARD,
            element: <AdminDashboard />,
          },
          {
            path: ROUTES.ADMIN_USERS,
            element: <AdminUsers />,
          },
          {
            path: ROUTES.ADMIN_PROJECTS,
            element: <AdminProjects />,
          },
        ],
      },

      // ============================================
      // Catch-all 404
      // ============================================
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

/**
 * AppRouter Component
 * 
 * Wraps the app with RouterProvider.
 * This is what gets rendered in main.tsx.
 */
export function AppRouter() {
  return <RouterProvider router={router} />;
}
