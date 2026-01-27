/**
 * ProviderDashboard.tsx - Provider Dashboard Page
 * 
 * Main dashboard for project providers/companies showing:
 * - Overview stats (projects, applications received)
 * - Recent applications to review
 * - Active projects
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/stores';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';
import { projectsService, applicationsService } from '@/services';
import { StatusBadge } from '@/components/projects';
import { ApplicationStatusBadge } from '@/components/applications';
import type { Project, Application } from '@/types';
import { 
  FolderOpen, 
  Rocket, 
  Users, 
  Clock, 
  Plus, 
  ArrowRight,
  Briefcase
} from 'lucide-react';

export function ProviderDashboard() {
  const { user } = useAuthStore();
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch data on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch provider's projects
        const projectsResponse = await projectsService.getMyProjects();
        const myProjects = projectsResponse.projects || [];
        setProjects(myProjects);

        // Fetch applications for each open project (limit to first 3 for dashboard)
        const openProjects = myProjects.filter(p => p.status === 'open').slice(0, 3);
        const applicationPromises = openProjects.map(p => 
          applicationsService.getProjectApplications(p.id)
        );
        
        const applicationResults = await Promise.all(applicationPromises);
        
        // Flatten and sort by date, take recent 5
        const allApplications = applicationResults
          .flatMap((result, index) => 
            (result.applications || []).map(app => ({
              ...app,
              project: openProjects[index], // Attach project info
            }))
          )
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 5);
        
        setRecentApplications(allApplications);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Calculate stats from real data
  const stats = {
    totalProjects: projects.length,
    openProjects: projects.filter(p => p.status === 'open').length,
    inProgressProjects: projects.filter(p => p.status === 'in_progress').length,
    pendingApplications: recentApplications.filter(a => a.status === 'pending').length,
  };

  // Get active projects (open or in_progress)
  const activeProjects = projects
    .filter(p => p.status === 'open' || p.status === 'in_progress')
    .slice(0, 5);

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your projects and review applications
          </p>
        </div>
        <Button asChild>
          <Link to={ROUTES.PROVIDER_PROJECT_NEW}>
            <Plus className="h-4 w-4 mr-2" />
            Create Project
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            <FolderOpen className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.totalProjects}</div>
                <p className="text-xs text-muted-foreground">
                  All time
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Projects</CardTitle>
            <Rocket className="h-5 w-5 text-green-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.openProjects}</div>
                <p className="text-xs text-muted-foreground">
                  Accepting applications
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Users className="h-5 w-5 text-purple-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.inProgressProjects}</div>
                <p className="text-xs text-muted-foreground">
                  Active work
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
            <Clock className="h-5 w-5 text-yellow-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.pendingApplications}</div>
                <p className="text-xs text-muted-foreground">
                  Needs attention
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Applications */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Applications</CardTitle>
                <CardDescription>Applications needing review</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : recentApplications.length > 0 ? (
              <div className="space-y-4">
                {recentApplications.map((app) => (
                  <Link 
                    key={app.id}
                    to={`/provider/projects/${app.project_id}/applications`}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">
                        {app.seeker?.name || 'Applicant'}
                      </h4>
                      <p className="text-sm text-muted-foreground truncate">
                        {app.project?.title || 'Project'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatRelativeTime(app.created_at)}
                      </span>
                      <ApplicationStatusBadge status={app.status} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No pending applications</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Projects */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active Projects</CardTitle>
                <CardDescription>Your current projects</CardDescription>
              </div>
              <Link to={ROUTES.PROVIDER_PROJECTS}>
                <Button variant="outline" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : activeProjects.length > 0 ? (
              <div className="space-y-4">
                {activeProjects.map((project) => (
                  <Link
                    key={project.id}
                    to={`/provider/projects/${project.id}/applications`}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{project.title}</h4>
                      <p className="text-sm text-muted-foreground">
                        {project.duration_weeks} weeks • {project.hours_per_week}h/week
                      </p>
                    </div>
                    <StatusBadge status={project.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Briefcase className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground mb-4">No active projects</p>
                <Button asChild>
                  <Link to={ROUTES.PROVIDER_PROJECT_NEW}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Project
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button asChild>
              <Link to={ROUTES.PROVIDER_PROJECT_NEW}>
                <Plus className="h-4 w-4 mr-2" />
                Create Project
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to={ROUTES.PROVIDER_PROJECTS}>
                <FolderOpen className="h-4 w-4 mr-2" />
                My Projects
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to={ROUTES.PROVIDER_PROFILE}>
                <Users className="h-4 w-4 mr-2" />
                Company Profile
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
