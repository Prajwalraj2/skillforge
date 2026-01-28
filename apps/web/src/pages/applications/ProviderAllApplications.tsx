/**
 * ProviderAllApplications.tsx - All Applications for Provider
 * 
 * Shows ALL applications across ALL projects owned by the provider.
 * Consolidated view for easier management.
 */

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApplicationCard } from '@/components/applications';
import { applicationsService, projectsService } from '@/services';
import type { Application, ApplicationStatus, Project } from '@/types';
import { 
  Users, 
  Loader2, 
  Search, 
  Filter,
  Inbox,
  Clock,
  CheckCircle,
  XCircle,
  FileText
} from 'lucide-react';
import { ROUTES } from '@/config/constants';

// Extended application type with project info
interface ApplicationWithProject extends Application {
  project?: Project;
}

export function ProviderAllApplications() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [applications, setApplications] = useState<ApplicationWithProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [activeTab, setActiveTab] = useState<'all' | ApplicationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  
  // Action dialog state
  const [actionApp, setActionApp] = useState<Application | null>(null);
  const [actionType, setActionType] = useState<'accept' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch all projects and their applications
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // First, get all provider's projects
        const projectsResponse = await projectsService.getMyProjects();
        const myProjects = projectsResponse.projects || [];
        setProjects(myProjects);

        // Then fetch applications for each project
        const applicationPromises = myProjects.map(async (project) => {
          try {
            const appsResponse = await applicationsService.getProjectApplications(project.id);
            // Attach project info to each application
            return (appsResponse.applications || []).map(app => ({
              ...app,
              project,
            }));
          } catch {
            return [];
          }
        });
        
        const applicationResults = await Promise.all(applicationPromises);
        
        // Flatten and sort by date (newest first)
        const allApplications = applicationResults
          .flat()
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        
        setApplications(allApplications);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load applications.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAccept = (application: Application) => {
    setActionApp(application);
    setActionType('accept');
  };

  const handleReject = (application: Application) => {
    setActionApp(application);
    setActionType('reject');
    setRejectionReason('');
  };

  const closeDialog = () => {
    setActionApp(null);
    setActionType(null);
    setRejectionReason('');
  };

  const processAction = async () => {
    if (!actionApp || !actionType) return;
    
    setIsProcessing(true);
    try {
      await applicationsService.updateStatus(actionApp.id, {
        status: actionType === 'accept' ? 'accepted' : 'rejected',
        rejection_reason: actionType === 'reject' ? rejectionReason : undefined,
      });
      
      // Update local state
      setApplications(prev => 
        prev.map(app => 
          app.id === actionApp.id 
            ? { 
                ...app, 
                status: (actionType === 'accept' ? 'accepted' : 'rejected') as ApplicationStatus,
                rejection_reason: actionType === 'reject' ? rejectionReason : undefined,
              } 
            : app
        )
      );
      
      closeDialog();
    } catch (err) {
      console.error('Failed to update application:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter applications
  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      // Status filter
      if (activeTab !== 'all' && app.status !== activeTab) return false;
      
      // Project filter
      if (selectedProject !== 'all' && app.project_id !== selectedProject) return false;
      
      // Search filter (applicant name or project title)
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesApplicant = app.seeker?.name?.toLowerCase().includes(query);
        const matchesProject = app.project?.title?.toLowerCase().includes(query);
        const matchesCoverLetter = app.cover_letter?.toLowerCase().includes(query);
        if (!matchesApplicant && !matchesProject && !matchesCoverLetter) return false;
      }
      
      return true;
    });
  }, [applications, activeTab, selectedProject, searchQuery]);

  // Count by status
  const counts = useMemo(() => ({
    all: applications.length,
    pending: applications.filter(app => app.status === 'pending').length,
    reviewed: applications.filter(app => app.status === 'reviewed').length,
    accepted: applications.filter(app => app.status === 'accepted').length,
    rejected: applications.filter(app => app.status === 'rejected').length,
  }), [applications]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-full max-w-md" />
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">All Applications</h1>
          <p className="text-muted-foreground mt-1">
            Manage applications across all your projects
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('all')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Inbox className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.all}</div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('pending')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.pending}</div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('reviewed')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
            <FileText className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.reviewed}</div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('accepted')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accepted</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.accepted}</div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('rejected')}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.rejected}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by applicant or project..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <Select value={selectedProject} onValueChange={setSelectedProject}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
        <TabsList>
          <TabsTrigger value="all">
            All ({counts.all})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending ({counts.pending})
          </TabsTrigger>
          <TabsTrigger value="accepted">
            Accepted ({counts.accepted})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({counts.rejected})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredApplications.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredApplications.map((application) => (
                <div key={application.id} className="relative">
                  {/* Project badge */}
                  <Link 
                    to={`/provider/projects/${application.project_id}/applications`}
                    className="absolute -top-2 left-4 z-10 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full hover:bg-primary/90 transition-colors"
                  >
                    {application.project?.title || 'Project'}
                  </Link>
                  <ApplicationCard
                    application={application}
                    variant="provider"
                    onAccept={handleAccept}
                    onReject={handleReject}
                    className="pt-4"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {applications.length === 0 
                  ? "No applications yet" 
                  : "No matching applications"}
              </h3>
              <p className="text-muted-foreground mb-6">
                {applications.length === 0
                  ? "Applications will appear here once seekers apply to your projects."
                  : "Try adjusting your filters to see more applications."}
              </p>
              {applications.length === 0 && (
                <Button asChild>
                  <Link to={ROUTES.PROVIDER_PROJECTS}>
                    View My Projects
                  </Link>
                </Button>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Accept/Reject Dialog */}
      <Dialog open={!!actionApp} onOpenChange={() => !isProcessing && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'accept' ? 'Accept Application' : 'Reject Application'}
            </DialogTitle>
            <DialogDescription>
              {actionType === 'accept' 
                ? `Accept ${actionApp?.seeker?.name}'s application for "${(actionApp as ApplicationWithProject)?.project?.title}"?`
                : `Reject ${actionApp?.seeker?.name}'s application?`}
            </DialogDescription>
          </DialogHeader>

          {actionType === 'reject' && (
            <div className="space-y-2">
              <Label htmlFor="rejectionReason">
                Feedback for applicant (optional)
              </Label>
              <Textarea
                id="rejectionReason"
                placeholder="Help the applicant understand why they weren't selected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                disabled={isProcessing}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Constructive feedback helps seekers improve.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeDialog}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={processAction}
              disabled={isProcessing}
              variant={actionType === 'reject' ? 'destructive' : 'default'}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : actionType === 'accept' ? (
                'Accept'
              ) : (
                'Reject'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


