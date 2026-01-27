/**
 * ApplicationCard.tsx - Application Card Component
 * 
 * Displays an application in a card format for listings.
 * Used in both seeker's "My Applications" and provider's "Project Applications".
 */

import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ApplicationStatusBadge } from './ApplicationStatusBadge';
import { CategoryBadge } from '@/components/projects';
import { cn } from '@/lib/utils';
import type { Application } from '@/types';
import { Calendar, Clock, User, ArrowRight, ExternalLink } from 'lucide-react';

interface ApplicationCardProps {
  application: Application;
  className?: string;
  variant?: 'seeker' | 'provider';
  onAccept?: (application: Application) => void;
  onReject?: (application: Application) => void;
  onWithdraw?: (application: Application) => void;
  onViewDetails?: (application: Application) => void;
}

export function ApplicationCard({ 
  application, 
  className,
  variant = 'seeker',
  onAccept,
  onReject,
  onWithdraw,
  onViewDetails,
}: ApplicationCardProps) {
  const isSeeker = variant === 'seeker';
  const canWithdraw = isSeeker && 
    application.status !== 'accepted' && 
    application.status !== 'rejected' && 
    application.status !== 'withdrawn';
  
  const canManage = !isSeeker && 
    (application.status === 'pending' || application.status === 'reviewed');

  // Get initials for avatar
  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <Card className={cn('hover:shadow-md transition-shadow', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          {isSeeker ? (
            // Seeker view: Show project info
            <div className="space-y-1 flex-1">
              <Link 
                to={`/projects/${application.project_id}`}
                className="block"
              >
                <h3 className="font-semibold text-lg leading-tight hover:text-primary transition-colors line-clamp-1">
                  {application.project?.title || 'Project'}
                </h3>
              </Link>
              {application.project && (
                <div className="flex items-center gap-2">
                  <CategoryBadge category={application.project.category} />
                </div>
              )}
            </div>
          ) : (
            // Provider view: Show applicant info
            <div className="flex items-center gap-3 flex-1">
              <Avatar className="h-10 w-10">
                <AvatarImage src={application.seeker?.avatar} />
                <AvatarFallback>
                  {getInitials(application.seeker?.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold leading-tight">
                  {application.seeker?.name || 'Applicant'}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {application.seeker?.email}
                </p>
              </div>
            </div>
          )}
          
          <ApplicationStatusBadge status={application.status} />
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        {/* Cover letter preview */}
        {application.cover_letter && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {application.cover_letter}
          </p>
        )}
        
        {/* Portfolio links for provider view */}
        {!isSeeker && application.portfolio_links && application.portfolio_links.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {application.portfolio_links.slice(0, 2).map((link, idx) => (
              <a
                key={idx}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                Portfolio {idx + 1}
              </a>
            ))}
          </div>
        )}
        
        {/* Meta info */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>Applied {new Date(application.created_at).toLocaleDateString()}</span>
          </div>
          {application.reviewed_at && (
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>Reviewed {new Date(application.reviewed_at).toLocaleDateString()}</span>
            </div>
          )}
        </div>
        
        {/* Rejection reason if rejected */}
        {application.status === 'rejected' && application.rejection_reason && (
          <div className="mt-3 p-2 bg-red-50 dark:bg-red-950/30 rounded text-sm text-red-700 dark:text-red-400">
            <strong>Feedback:</strong> {application.rejection_reason}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="pt-3 border-t">
        <div className="flex gap-2 w-full">
          {/* Seeker actions */}
          {isSeeker && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                asChild
              >
                <Link to={`/projects/${application.project_id}`}>
                  View Project
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
              {canWithdraw && onWithdraw && (
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onWithdraw(application)}
                >
                  Withdraw
                </Button>
              )}
            </>
          )}
          
          {/* Provider actions */}
          {!isSeeker && (
            <>
              {onViewDetails && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => onViewDetails(application)}
                >
                  View Details
                </Button>
              )}
              {canManage && onAccept && (
                <Button 
                  size="sm"
                  onClick={() => onAccept(application)}
                >
                  Accept
                </Button>
              )}
              {canManage && onReject && (
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => onReject(application)}
                >
                  Reject
                </Button>
              )}
            </>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}

