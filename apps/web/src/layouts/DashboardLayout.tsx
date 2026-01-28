/**
 * DashboardLayout.tsx - Dashboard Layout Component
 * 
 * Layout for authenticated dashboard pages.
 * Contains:
 * - Sidebar navigation
 * - Top header with user menu
 * - Main content area
 * 
 * This is a placeholder - we'll build out the full
 * sidebar and header components later.
 */

import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores';
import { ROUTES } from '@/config/constants';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export function DashboardLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const location = useLocation();
  
  // If not authenticated, redirect to login
  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  // Get initials for avatar fallback
  const initials = user.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);


  // Navigation items based on role
  const getNavItems = () => {
    switch (user.role) {
      case 'provider':
        return [
          { label: 'Dashboard', href: ROUTES.PROVIDER_DASHBOARD },
          { label: 'Projects', href: ROUTES.PROVIDER_PROJECTS },
          { label: 'Applications', href: ROUTES.PROVIDER_APPLICATIONS },
          { label: 'Profile', href: ROUTES.PROVIDER_PROFILE },
        ];
      case 'admin':
        return [
          { label: 'Dashboard', href: ROUTES.ADMIN_DASHBOARD },
          { label: 'Users', href: ROUTES.ADMIN_USERS },
          { label: 'Projects', href: ROUTES.ADMIN_PROJECTS },
        ];
      default: // seeker
        return [
          { label: 'Dashboard', href: ROUTES.SEEKER_DASHBOARD },
          { label: 'Browse Projects', href: ROUTES.SEEKER_PROJECTS },
          { label: 'My Applications', href: ROUTES.SEEKER_APPLICATIONS },
          { label: 'Profile', href: ROUTES.SEEKER_PROFILE },
        ];
    }
  };

  const navItems = getNavItems();

  const handleLogout = () => {
    logout();
    // Navigation will happen automatically due to the auth check above
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Top Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 dark:bg-slate-900/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-16 items-center justify-between px-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
              SkillForge
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  location.pathname === item.href
                    ? 'text-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right side: Theme toggle + User Menu */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {/* User Menu */}
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to={
                  user.role === 'provider' 
                    ? ROUTES.PROVIDER_PROFILE 
                    : user.role === 'admin'
                      ? ROUTES.ADMIN_DASHBOARD
                      : ROUTES.SEEKER_PROFILE
                }>
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6 px-4">
        <Outlet />
      </main>
    </div>
  );
}


