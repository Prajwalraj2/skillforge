/**
 * AdminDashboard.tsx - Admin Dashboard Page
 * 
 * Overview page for administrators showing platform statistics
 * and quick access to management features.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { adminService, projectsService } from '@/services';
import { ROUTES } from '@/config/constants';
import type { User, Project } from '@/types';
import {
  Users,
  FolderKanban,
  Clock,
  Shield,
  ArrowRight,
  UserCheck,
  Building2,
  AlertCircle,
} from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalProjects: number;
  pendingProjects: number;
  recentUsers: User[];
  pendingProjectsList: Project[];
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalProjects: 0,
    pendingProjects: 0,
    recentUsers: [],
    pendingProjectsList: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch all data in parallel
        const [usersResult, pendingResult, allProjectsResult] = await Promise.all([
          adminService.listUsers({ page_size: 5 }),
          adminService.listPendingProjects({ page_size: 5 }),
          projectsService.list({ page_size: 1 }), // Just to get total count
        ]);
        
        setStats({
          totalUsers: usersResult.total,
          totalProjects: allProjectsResult.total,
          pendingProjects: pendingResult.total,
          recentUsers: usersResult.users,
          pendingProjectsList: pendingResult.projects,
        });
      } catch (err) {
        console.error('Failed to fetch admin stats:', err);
        setError('Failed to load dashboard data.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-4">Error</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={() => window.location.reload()}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Platform overview and management
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              Registered accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProjects}</div>
            <p className="text-xs text-muted-foreground">
              All projects
            </p>
          </CardContent>
        </Card>

        <Card className={stats.pendingProjects > 0 ? 'border-yellow-500/50 bg-yellow-50/50 dark:bg-yellow-950/20' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingProjects}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting moderation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Actions</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link to={ROUTES.ADMIN_USERS}>Users</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to={ROUTES.ADMIN_PROJECTS}>Projects</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Users */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Users</CardTitle>
                <CardDescription>Newly registered accounts</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to={ROUTES.ADMIN_USERS}>
                  View all
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {stats.recentUsers.length > 0 ? (
              <div className="space-y-4">
                {stats.recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-3">
                    <div className={`
                      h-10 w-10 rounded-full flex items-center justify-center
                      ${user.role === 'provider' 
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' 
                        : user.role === 'admin'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                          : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      }
                    `}>
                      {user.role === 'provider' ? (
                        <Building2 className="h-5 w-5" />
                      ) : user.role === 'admin' ? (
                        <Shield className="h-5 w-5" />
                      ) : (
                        <UserCheck className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`
                        text-xs px-2 py-0.5 rounded-full
                        ${user.role === 'provider' 
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' 
                          : user.role === 'admin'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                            : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        }
                      `}>
                        {user.role}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {user.tier}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No users yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Projects */}
        <Card className={stats.pendingProjects > 0 ? 'border-yellow-500/50' : ''}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Pending Projects
                  {stats.pendingProjects > 0 && (
                    <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-yellow-500 rounded-full">
                      {stats.pendingProjects}
                    </span>
                  )}
                </CardTitle>
                <CardDescription>Projects awaiting review</CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to={ROUTES.ADMIN_PROJECTS}>
                  Review all
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {stats.pendingProjectsList.length > 0 ? (
              <div className="space-y-4">
                {stats.pendingProjectsList.map((project) => (
                  <div key={project.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Clock className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{project.title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {project.description}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-muted-foreground">
                          by {project.provider?.name || 'Unknown'}
                        </span>
                        <span className="text-xs text-muted-foreground">•</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(project.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FolderKanban className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No pending projects</p>
                <p className="text-xs mt-1">All caught up! 🎉</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
              <Link to={ROUTES.ADMIN_USERS}>
                <Users className="h-6 w-6" />
                <span>Manage Users</span>
                <span className="text-xs text-muted-foreground">View and edit users</span>
              </Link>
            </Button>
            
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
              <Link to={ROUTES.ADMIN_PROJECTS}>
                <FolderKanban className="h-6 w-6" />
                <span>Moderate Projects</span>
                <span className="text-xs text-muted-foreground">Review submissions</span>
              </Link>
            </Button>
            
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
              <Link to={ROUTES.ADMIN_PROJECTS}>
                <Clock className="h-6 w-6 text-yellow-600" />
                <span>Pending Review</span>
                <span className="text-xs text-muted-foreground">
                  {stats.pendingProjects} project{stats.pendingProjects !== 1 ? 's' : ''} waiting
                </span>
              </Link>
            </Button>
            
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 opacity-50 cursor-not-allowed" disabled>
              <Shield className="h-6 w-6" />
              <span>Platform Settings</span>
              <span className="text-xs text-muted-foreground">Coming soon</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

