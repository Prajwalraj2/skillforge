/**
 * ProjectDetail.tsx - Single Project View
 * 
 * Shows full details of a project with apply button for seekers.
 */

import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge, CategoryBadge, SkillBadge } from '@/components/projects';
import { ApplyModal } from '@/components/applications';
import { projectsService, applicationsService } from '@/services';
import { useAuthStore } from '@/stores';
import { useToast } from '@/hooks/use-toast';
import { ROUTES } from '@/config/constants';
import type { Project } from '@/types';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  Users, 
  Star,
  CheckCircle2,
  GraduationCap,
  Send,
  Building2,
  Check
} from 'lucide-react';

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const { toast } = useToast();
  
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(false);

  // Fetch project
  useEffect(() => {
    const fetchProject = async () => {
      if (!id) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await projectsService.getById(id);
        setProject(data);
      } catch (err) {
        console.error('Failed to fetch project:', err);
        setError('Failed to load project. It may have been removed.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [id]);

  // Check if user has already applied
  useEffect(() => {
    const checkApplication = async () => {
      if (!isAuthenticated || !id || user?.role !== 'seeker') return;
      
      setCheckingApplication(true);
      try {
        const applied = await applicationsService.hasApplied(id);
        setHasApplied(applied);
      } catch (err) {
        console.error('Failed to check application status:', err);
      } finally {
        setCheckingApplication(false);
      }
    };

    checkApplication();
  }, [isAuthenticated, id, user?.role]);

  const handleApply = () => {
    if (!isAuthenticated) {
      navigate(ROUTES.LOGIN, { state: { from: { pathname: `/projects/${id}` } } });
      return;
    }
    setShowApplyModal(true);
  };

  const handleApplySuccess = () => {
    setHasApplied(true);
    toast({
      title: 'Application Submitted!',
      description: 'Your application has been sent to the provider.',
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Skeleton className="h-8 w-32 mb-6" />
        <Skeleton className="h-12 w-3/4 mb-4" />
        <Skeleton className="h-6 w-1/2 mb-8" />
        <Skeleton className="h-64 w-full mb-6" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Project Not Found</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button asChild>
          <Link to={ROUTES.PROJECTS}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Projects
          </Link>
        </Button>
      </div>
    );
  }

  const totalHours = project.duration_weeks * project.hours_per_week;
  const canApply = project.status === 'open' && user?.role === 'seeker' && !hasApplied;
  const isProvider = user?.role === 'provider';
  const isOwnProject = isProvider && project.provider_id === user?.id;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" asChild>
        <Link to={ROUTES.PROJECTS}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Link>
      </Button>

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-1">
            {project.is_featured && (
              <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400 text-sm font-medium mb-2">
                <Star className="h-4 w-4 fill-current" />
                Featured Project
              </div>
            )}
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              {project.title}
            </h1>
            {project.provider && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Building2 className="h-4 w-4" />
                <span>Posted by {project.provider.name}</span>
              </div>
            )}
          </div>
          <StatusBadge status={project.status} />
        </div>

        {/* Category & Meta */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <CategoryBadge category={project.category} />
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{project.duration_weeks} weeks</span>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{project.hours_per_week} hours/week</span>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>~{totalHours} total hours</span>
          </div>
        </div>

        {/* Action Buttons */}
        {canApply && !checkingApplication && (
          <Button size="lg" onClick={handleApply} className="w-full sm:w-auto">
            <Send className="h-4 w-4 mr-2" />
            Apply to this Project
          </Button>
        )}
        
        {hasApplied && (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg">
            <Check className="h-4 w-4" />
            You've already applied to this project
          </div>
        )}

        {isOwnProject && (
          <Button size="lg" asChild>
            <Link to={`/provider/projects/${project.id}/applications`}>
              <Users className="h-4 w-4 mr-2" />
              View Applications
            </Link>
          </Button>
        )}
        
        {!isAuthenticated && project.status === 'open' && (
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <p className="text-muted-foreground mb-2">
              Sign in as a seeker to apply to this project
            </p>
            <Button asChild>
              <Link to={ROUTES.LOGIN} state={{ from: { pathname: `/projects/${id}` } }}>
                Sign In to Apply
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="space-y-6">
        {/* Description */}
        <Card>
          <CardHeader>
            <CardTitle>About this Project</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">
              {project.description}
            </p>
          </CardContent>
        </Card>

        {/* Skills Required */}
        <Card>
          <CardHeader>
            <CardTitle>Skills You'll Use</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {project.skills.map((skill) => (
                <SkillBadge key={skill} skill={skill} size="md" />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Deliverables */}
        {project.deliverables && project.deliverables.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                What You'll Deliver
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {project.deliverables.map((item, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500 mt-1 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Learning Outcomes */}
        {project.learning_outcomes && project.learning_outcomes.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-primary" />
                What You'll Learn
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {project.learning_outcomes.map((item, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <GraduationCap className="h-4 w-4 text-primary mt-1 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Project Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-muted-foreground">Duration</dt>
                <dd className="font-medium">{project.duration_weeks} weeks</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Time Commitment</dt>
                <dd className="font-medium">{project.hours_per_week} hours/week</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Minimum Tier</dt>
                <dd className="font-medium capitalize">{project.min_tier}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Posted</dt>
                <dd className="font-medium">
                  {new Date(project.created_at).toLocaleDateString()}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Bottom CTA */}
      {canApply && !checkingApplication && (
        <div className="mt-8 p-6 bg-primary/5 rounded-lg text-center">
          <h3 className="text-xl font-semibold mb-2">Ready to get started?</h3>
          <p className="text-muted-foreground mb-4">
            Apply now and take the next step in your learning journey.
          </p>
          <Button size="lg" onClick={handleApply}>
            <Send className="h-4 w-4 mr-2" />
            Apply to this Project
          </Button>
        </div>
      )}

      {/* Apply Modal */}
      {project && (
        <ApplyModal
          project={project}
          open={showApplyModal}
          onOpenChange={setShowApplyModal}
          onSuccess={handleApplySuccess}
        />
      )}
    </div>
  );
}
