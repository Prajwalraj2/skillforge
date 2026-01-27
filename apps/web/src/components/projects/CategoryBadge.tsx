/**
 * CategoryBadge.tsx - Project Category Badge
 * 
 * Displays the project category with icon.
 */

import { cn } from '@/lib/utils';
import type { ProjectCategory } from '@/types';
import { PROJECT_CATEGORIES } from '@/config/constants';
import { 
  Code2, 
  Smartphone, 
  Palette, 
  BarChart3, 
  Server, 
  FileText, 
  Video, 
  Megaphone, 
  Briefcase 
} from 'lucide-react';

interface CategoryBadgeProps {
  category: ProjectCategory;
  className?: string;
  showIcon?: boolean;
}

const categoryIcons: Record<ProjectCategory, React.ComponentType<{ className?: string }>> = {
  web_development: Code2,
  mobile_development: Smartphone,
  ui_ux_design: Palette,
  data_science: BarChart3,
  devops: Server,
  content_writing: FileText,
  video_editing: Video,
  marketing: Megaphone,
  product_management: Briefcase,
};

export function CategoryBadge({ category, className, showIcon = true }: CategoryBadgeProps) {
  const Icon = categoryIcons[category];
  const label = PROJECT_CATEGORIES[category] || category;
  
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium',
        'bg-secondary text-secondary-foreground',
        className
      )}
    >
      {showIcon && Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </span>
  );
}

