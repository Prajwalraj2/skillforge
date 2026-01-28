/**
 * AdminProjects.tsx - Admin Project Moderation Page
 * 
 * Allows administrators to review and moderate projects.
 * Features: List pending projects, approve, reject with reason.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { adminService, projectsService } from '@/services';
import type { Project } from '@/types';
import {
  FolderKanban,
  Clock,
  CheckCircle,
  XCircle,
  ExternalLink,
  Calendar,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Eye,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
} from 'lucide-react';
import { StatusBadge, CategoryBadge, SkillBadge } from '@/components/projects';

type ViewMode = 'pending' | 'all';

export function AdminProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [pendingProjects, setPendingProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>('pending');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  
  // Action states
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [actionType, setActionType] = useState<'view' | 'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch projects based on view mode
  useEffect(() => {
    const fetchProjects = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        if (viewMode === 'pending') {
          const result = await adminService.listPendingProjects({
            page,
            page_size: pageSize,
          });
          setPendingProjects(result.projects);
          setTotalPages(result.total_pages);
          setTotal(result.total);
        } else {
          const result = await projectsService.list({
            page,
            page_size: pageSize,
          });
          setProjects(result.projects);
          setTotalPages(result.total_pages);
          setTotal(result.total);
        }
      } catch (err) {
        console.error('Failed to fetch projects:', err);
        setError('Failed to load projects.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
  }, [viewMode, page]);

  const handleApprove = async () => {
    if (!selectedProject) return;
    
    setIsProcessing(true);
    try {
      await adminService.approveProject(selectedProject.id);
      
      // Remove from pending list
      setPendingProjects(prev => prev.filter(p => p.id !== selectedProject.id));
      setTotal(prev => prev - 1);
      
      closeDialog();
    } catch (err) {
      console.error('Failed to approve project:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedProject) return;
    
    setIsProcessing(true);
    try {
      await adminService.rejectProject(selectedProject.id, {
        reason: rejectionReason || undefined,
      });
      
      // Remove from pending list
      setPendingProjects(prev => prev.filter(p => p.id !== selectedProject.id));
      setTotal(prev => prev - 1);
      
      closeDialog();
    } catch (err) {
      console.error('Failed to reject project:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const openDialog = (project: Project, action: 'view' | 'approve' | 'reject') => {
    setSelectedProject(project);
    setActionType(action);
    setRejectionReason('');
  };

  const closeDialog = () => {
    setSelectedProject(null);
    setActionType(null);
    setRejectionReason('');
  };

  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const currentProjects = viewMode === 'pending' ? pendingProjects : projects;

  if (isLoading && currentProjects.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-12 w-full max-w-md" />
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Project Moderation</h1>
        <p className="text-muted-foreground mt-1">
          Review and moderate platform projects
        </p>
      </div>

      {/* View Mode Tabs */}
      <Tabs value={viewMode} onValueChange={(v) => { setViewMode(v as ViewMode); setPage(1); }}>
        <TabsList>
          <TabsTrigger value="pending" className="gap-2">
            <Clock className="h-4 w-4" />
            Pending Review
            {pendingProjects.length > 0 && viewMode !== 'pending' && (
              <Badge variant="secondary" className="ml-1">
                {pendingProjects.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="all" className="gap-2">
            <FolderKanban className="h-4 w-4" />
            All Projects
          </TabsTrigger>
        </TabsList>

        {/* Pending Projects */}
        <TabsContent value="pending" className="mt-6">
          {error ? (
            <Card>
              <CardContent className="py-8">
                <div className="text-center">
                  <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" />
                  <p className="text-destructive">{error}</p>
                  <Button className="mt-4" onClick={() => window.location.reload()}>
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : pendingProjects.length === 0 ? (
            <Card>
              <CardContent className="py-16">
                <div className="text-center">
                  <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">All caught up!</h3>
                  <p className="text-muted-foreground">
                    There are no projects pending review.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingProjects.map((project) => (
                <Card key={project.id} className="border-yellow-500/50">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-4 w-4 text-yellow-600" />
                          <span className="text-xs text-yellow-600 font-medium">Pending Review</span>
                        </div>
                        <CardTitle className="text-xl">{project.title}</CardTitle>
                        <CardDescription className="mt-1">
                          <CategoryBadge category={project.category} />
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => openDialog(project, 'view')}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button 
                          size="sm"
                          onClick={() => openDialog(project, 'approve')}
                        >
                          <ThumbsUp className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button 
                          variant="destructive"
                          size="sm"
                          onClick={() => openDialog(project, 'reject')}
                        >
                          <ThumbsDown className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                      {project.description}
                    </p>
                    
                    {/* Provider Info */}
                    <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-muted/50">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={project.provider?.avatar} />
                        <AvatarFallback>{getInitials(project.provider?.name)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm font-medium">{project.provider?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{project.provider?.email}</p>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3 inline mr-1" />
                        {new Date(project.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    
                    {/* Skills */}
                    {project.skills && project.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {project.skills.slice(0, 5).map((skill: string) => (
                          <SkillBadge key={skill} skill={skill} />
                        ))}
                        {project.skills.length > 5 && (
                          <span className="text-xs text-muted-foreground">
                            +{project.skills.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} ({total} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1 || isLoading}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || isLoading}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* All Projects */}
        <TabsContent value="all" className="mt-6">
          {error ? (
            <Card>
              <CardContent className="py-8">
                <div className="text-center">
                  <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" />
                  <p className="text-destructive">{error}</p>
                  <Button className="mt-4" onClick={() => window.location.reload()}>
                    Try Again
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : projects.length === 0 ? (
            <Card>
              <CardContent className="py-16">
                <div className="text-center">
                  <FolderKanban className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
                  <p className="text-muted-foreground">
                    Projects will appear here once providers create them.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => (
                <Card key={project.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <StatusBadge status={project.status} />
                        </div>
                        <CardTitle className="text-xl">
                          <Link 
                            to={`/projects/${project.id}`}
                            className="hover:text-primary transition-colors"
                          >
                            {project.title}
                          </Link>
                        </CardTitle>
                        <CardDescription className="mt-1">
                          <CategoryBadge category={project.category} />
                        </CardDescription>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        asChild
                      >
                        <Link to={`/projects/${project.id}`}>
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View
                        </Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                      {project.description}
                    </p>
                    
                    {/* Provider Info */}
                    <div className="flex items-center gap-3">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={project.provider?.avatar} />
                        <AvatarFallback className="text-xs">{getInitials(project.provider?.name)}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-muted-foreground">
                        {project.provider?.name || 'Unknown'}
                      </span>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(project.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {page} of {totalPages} ({total} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1 || isLoading}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || isLoading}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* View Project Dialog */}
      <Dialog open={actionType === 'view'} onOpenChange={() => closeDialog()}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedProject?.title}</DialogTitle>
            <DialogDescription>
              Project details for review
            </DialogDescription>
          </DialogHeader>

          {selectedProject && (
            <div className="space-y-6">
              {/* Provider */}
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={selectedProject.provider?.avatar} />
                  <AvatarFallback>{getInitials(selectedProject.provider?.name)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{selectedProject.provider?.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedProject.provider?.email}</p>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {selectedProject.description}
                </p>
              </div>

              {/* Skills */}
              {selectedProject.skills && selectedProject.skills.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Required Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.skills.map((skill: string) => (
                      <SkillBadge key={skill} skill={skill} />
                    ))}
                  </div>
                </div>
              )}

              {/* Deliverables */}
              {selectedProject.deliverables && selectedProject.deliverables.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Deliverables</h4>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {selectedProject.deliverables.map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Meta */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Category:</span>
                  <span className="ml-2 font-medium">{selectedProject.category}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="ml-2 font-medium">{selectedProject.duration_weeks} weeks</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Hours/Week:</span>
                  <span className="ml-2 font-medium">{selectedProject.hours_per_week} hrs</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Min Tier:</span>
                  <span className="ml-2 font-medium capitalize">{selectedProject.min_tier}</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeDialog}>
              Close
            </Button>
            <Button onClick={() => { closeDialog(); openDialog(selectedProject!, 'approve'); }}>
              <ThumbsUp className="h-4 w-4 mr-1" />
              Approve
            </Button>
            <Button variant="destructive" onClick={() => { closeDialog(); openDialog(selectedProject!, 'reject'); }}>
              <ThumbsDown className="h-4 w-4 mr-1" />
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <Dialog open={actionType === 'approve'} onOpenChange={() => !isProcessing && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve "{selectedProject?.title}"?
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400">
            <CheckCircle className="h-5 w-5 inline mr-2" />
            This project will be published and visible to seekers.
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={isProcessing}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <ThumbsUp className="h-4 w-4 mr-1" />
                  Approve Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={actionType === 'reject'} onOpenChange={() => !isProcessing && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Project</DialogTitle>
            <DialogDescription>
              Reject "{selectedProject?.title}"? Please provide a reason.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400">
              <XCircle className="h-5 w-5 inline mr-2" />
              This project will be rejected and the provider will be notified.
            </div>

            <div className="space-y-2">
              <Label htmlFor="rejectionReason">Reason for rejection (optional)</Label>
              <Textarea
                id="rejectionReason"
                placeholder="Explain why this project is being rejected..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                disabled={isProcessing}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                This feedback will be sent to the project creator.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={isProcessing}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={isProcessing}>
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Rejecting...
                </>
              ) : (
                <>
                  <ThumbsDown className="h-4 w-4 mr-1" />
                  Reject Project
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

