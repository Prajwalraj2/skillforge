/**
 * ProjectApplications.tsx - Provider's View of Project Applications
 * 
 * Shows all applications for a specific project owned by the provider.
 */

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { ArrowLeft, Users, Loader2 } from 'lucide-react';
import { ROUTES } from '@/config/constants';

export function ProjectApplications() {
  const { id: projectId } = useParams<{ id: string }>();
  
  const [project, setProject] = useState<Project | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | ApplicationStatus>('all');
  
  // Action dialog state
  const [actionApp, setActionApp] = useState<Application | null>(null);
  const [actionType, setActionType] = useState<'accept' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch project and applications
  useEffect(() => {
    const fetchData = async () => {
      if (!projectId) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const [projectData, appsData] = await Promise.all([
          projectsService.getById(projectId),
          applicationsService.getProjectApplications(projectId),
        ]);
        
        setProject(projectData);
        setApplications(appsData.applications || []);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load applications.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [projectId]);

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

  // Filter applications by status
  const filteredApplications = activeTab === 'all' 
    ? applications 
    : applications.filter(app => app.status === activeTab);

  // Count by status
  const counts = {
    all: applications.length,
    pending: applications.filter(app => app.status === 'pending').length,
    accepted: applications.filter(app => app.status === 'accepted').length,
    rejected: applications.filter(app => app.status === 'rejected').length,
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-32 mb-6" />
        <Skeleton className="h-10 w-full max-w-md mb-4" />
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Error</h2>
        <p className="text-muted-foreground mb-6">{error || 'Project not found'}</p>
        <Button asChild>
          <Link to={ROUTES.PROVIDER_PROJECTS}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to My Projects
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" asChild>
        <Link to={ROUTES.PROVIDER_PROJECTS}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to My Projects
        </Link>
      </Button>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Applications</h1>
        <p className="text-muted-foreground mt-1">
          {project.title}
        </p>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
        <TabsList className="mb-6">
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

        <TabsContent value={activeTab} className="mt-0">
          {filteredApplications.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredApplications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  variant="provider"
                  onAccept={handleAccept}
                  onReject={handleReject}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {activeTab === 'all' 
                  ? "No applications yet" 
                  : `No ${activeTab} applications`}
              </h3>
              <p className="text-muted-foreground">
                {activeTab === 'all'
                  ? "Applications will appear here once seekers apply to your project."
                  : "Applications with this status will appear here."}
              </p>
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
                ? `Accept ${actionApp?.seeker?.name}'s application for this project?`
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

