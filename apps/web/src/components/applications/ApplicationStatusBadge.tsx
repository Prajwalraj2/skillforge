/**
 * ApplicationStatusBadge.tsx - Application Status Badge Component
 * 
 * Displays application status with appropriate color coding.
 */

import { cn } from '@/lib/utils';
import type { ApplicationStatus } from '@/types';
import { APPLICATION_STATUSES } from '@/config/constants';

interface ApplicationStatusBadgeProps {
  status: ApplicationStatus;
  className?: string;
}

const statusStyles: Record<ApplicationStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  reviewed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  trial: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  accepted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  withdrawn: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export function ApplicationStatusBadge({ status, className }: ApplicationStatusBadgeProps) {
  const statusInfo = APPLICATION_STATUSES[status];
  
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        statusStyles[status],
        className
      )}
    >
      {statusInfo?.label || status}
    </span>
  );
}

