/**
 * ProjectCard.tsx - Project Card Component
 * 
 * Displays a project in a card format for listings.
 */

import { Link } from 'react-router-dom';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from './StatusBadge';
import { CategoryBadge } from './CategoryBadge';
import { SkillBadge } from './SkillBadge';
import { cn } from '@/lib/utils';
import type { Project } from '@/types';
import { Clock, Users, Calendar, Star, ArrowRight } from 'lucide-react';

interface ProjectCardProps {
  project: Project;
  className?: string;
  showStatus?: boolean;
  showActions?: boolean;
  onEdit?: (project: Project) => void;
  onDelete?: (project: Project) => void;
}

export function ProjectCard({ 
  project, 
  className,
  showStatus = false,
  showActions = false,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  // Calculate total hours
  const totalHours = project.duration_weeks * project.hours_per_week;
  
  return (
    <Card className={cn(
      'group hover:shadow-lg transition-all duration-200',
      project.is_featured && 'ring-2 ring-yellow-400 dark:ring-yellow-500',
      className
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 flex-1">
            {/* Featured badge */}
            {project.is_featured && (
              <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400 text-xs font-medium mb-1">
                <Star className="h-3 w-3 fill-current" />
                Featured
              </div>
            )}
            
            {/* Title */}
            <Link 
              to={`/projects/${project.id}`}
              className="block"
            >
              <h3 className="font-semibold text-lg leading-tight hover:text-primary transition-colors line-clamp-2">
                {project.title}
              </h3>
            </Link>
            
            {/* Provider name */}
            {project.provider && (
              <p className="text-sm text-muted-foreground">
                by {project.provider.name}
              </p>
            )}
          </div>
          
          {/* Status badge */}
          {showStatus && (
            <StatusBadge status={project.status} />
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        {/* Category */}
        <div className="mb-3">
          <CategoryBadge category={project.category} />
        </div>
        
        {/* Description */}
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {project.description}
        </p>
        
        {/* Skills */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {project.skills.slice(0, 4).map((skill) => (
            <SkillBadge key={skill} skill={skill} />
          ))}
          {project.skills.length > 4 && (
            <span className="text-xs text-muted-foreground px-2 py-0.5">
              +{project.skills.length - 4} more
            </span>
          )}
        </div>
        
        {/* Meta info */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{project.duration_weeks} weeks</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{project.hours_per_week}h/week</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>~{totalHours}h total</span>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="pt-3 border-t">
        {showActions && onEdit && onDelete ? (
          // Provider actions
          <div className="flex flex-col gap-2 w-full">
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1"
                onClick={() => onEdit(project)}
              >
                Edit
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => onDelete(project)}
              >
                Delete
              </Button>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                size="sm" 
                className="flex-1"
                asChild
              >
                <Link to={`/provider/projects/${project.id}/applications`}>
                  <Users className="h-4 w-4 mr-1" />
                  Applications
                </Link>
              </Button>
              <Button 
                size="sm" 
                className="flex-1"
                asChild
              >
                <Link to={`/projects/${project.id}`}>
                  View
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          // Seeker view
          <Button 
            className="w-full group-hover:bg-primary/90"
            asChild
          >
            <Link to={`/projects/${project.id}`}>
              View Project
              <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

