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
} from '@/pages/applications';

// Profile Pages
import {
  SeekerProfileEdit,
  ProviderProfileEdit,
  PublicProfile,
} from '@/pages/profile';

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
            element: <PlaceholderPage title="All Applications" />,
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
            element: <PlaceholderPage title="Admin Dashboard" />,
          },
          {
            path: ROUTES.ADMIN_USERS,
            element: <PlaceholderPage title="Manage Users" />,
          },
          {
            path: ROUTES.ADMIN_PROJECTS,
            element: <PlaceholderPage title="Manage Projects" />,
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
 * Placeholder Page Component
 * 
 * Used for routes that haven't been built yet.
 * Shows a simple "Coming Soon" message.
 */
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground">This page is coming soon...</p>
    </div>
  );
}

/**
 * AppRouter Component
 * 
 * Wraps the app with RouterProvider.
 * This is what gets rendered in main.tsx.
 */
export function AppRouter() {
  return <RouterProvider router={router} />;
}
