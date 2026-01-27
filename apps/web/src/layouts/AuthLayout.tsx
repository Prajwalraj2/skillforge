/**
 * AuthLayout.tsx - Authentication Pages Layout
 * 
 * Layout for login, register, forgot password pages.
 * Features a split layout with branding on one side
 * and the auth form on the other.
 * 
 * Similar to the layout you see on many SaaS login pages.
 */

import { Outlet, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/stores';
import { ROUTES } from '@/config/constants';

export function AuthLayout() {
  // Get auth state
  const { isAuthenticated, user } = useAuthStore();
  
  // If already logged in, redirect to appropriate dashboard
  if (isAuthenticated && user) {
    const dashboardRoute = user.role === 'provider' 
      ? ROUTES.PROVIDER_DASHBOARD 
      : user.role === 'admin'
        ? ROUTES.ADMIN_DASHBOARD
        : ROUTES.SEEKER_DASHBOARD;
    
    return <Navigate to={dashboardRoute} replace />;
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding/Hero */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-12 flex-col justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
            SkillForge
          </span>
        </Link>
        
        {/* Hero Content */}
        <div className="space-y-6">
          <h1 className="text-4xl font-bold text-white">
            Build Real Experience.<br />
            Land Real Jobs.
          </h1>
          <p className="text-slate-300 text-lg max-w-md">
            Connect with companies offering real-world projects. 
            Build your portfolio with meaningful work experience.
          </p>
          
          {/* Stats or testimonials could go here */}
          <div className="flex gap-8 pt-4">
            <div>
              <div className="text-3xl font-bold text-white">500+</div>
              <div className="text-slate-400 text-sm">Active Projects</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">2,000+</div>
              <div className="text-slate-400 text-sm">Seekers</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">150+</div>
              <div className="text-slate-400 text-sm">Companies</div>
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <p className="text-slate-500 text-sm">
          © 2024 SkillForge. All rights reserved.
        </p>
      </div>

      {/* Right side - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-white dark:bg-slate-950">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link to="/" className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
              SkillForge
            </span>
          </Link>
          
          {/* Auth form renders here via Outlet */}
          <Outlet />
        </div>
      </div>
    </div>
  );
}


