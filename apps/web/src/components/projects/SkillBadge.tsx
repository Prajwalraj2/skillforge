/**
 * SkillBadge.tsx - Skill Tag Component
 * 
 * Displays a skill as a small badge/tag.
 */

import { cn } from '@/lib/utils';

interface SkillBadgeProps {
  skill: string;
  className?: string;
  variant?: 'default' | 'outline';
  size?: 'sm' | 'md';
}

export function SkillBadge({ 
  skill, 
  className,
  variant = 'default',
  size = 'sm'
}: SkillBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md font-medium',
        // Size variants
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-sm',
        // Style variants
        variant === 'default' && 'bg-primary/10 text-primary',
        variant === 'outline' && 'border border-border text-muted-foreground',
        className
      )}
    >
      {skill}
    </span>
  );
}

