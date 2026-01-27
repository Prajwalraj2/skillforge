/**
 * NotFound.tsx - 404 Page
 * 
 * Displayed when user navigates to a non-existent route.
 */

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/constants';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="text-center space-y-6 p-8">
        <h1 className="text-9xl font-bold text-slate-200 dark:text-slate-800">
          404
        </h1>
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">Page Not Found</h2>
          <p className="text-muted-foreground max-w-md">
            Sorry, we couldn't find the page you're looking for. 
            Perhaps you've mistyped the URL or the page has been moved.
          </p>
        </div>
        <div className="flex gap-4 justify-center">
          <Link to={ROUTES.HOME}>
            <Button>Go Home</Button>
          </Link>
          <Button variant="outline" onClick={() => window.history.back()}>
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
}


