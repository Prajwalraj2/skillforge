/**
 * RootLayout.tsx - Root Layout Component
 * 
 * The top-level layout that wraps the entire application.
 * Contains:
 * - Global providers (if any)
 * - Toaster for notifications
 * - Outlet for nested routes
 * 
 * Think of this like Next.js's app/layout.tsx
 */

import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';

export function RootLayout() {
  return (
    <>
      {/* Main content - React Router renders child routes here */}
      <Outlet />
      
      {/* Global toast notifications */}
      <Toaster />
    </>
  );
}


