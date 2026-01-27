/**
 * MyApplications.tsx - Seeker's Applications List
 * 
 * Shows all applications submitted by the logged-in seeker.
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ApplicationCard } from '@/components/applications';
import { applicationsService } from '@/services';
import type { Application, ApplicationStatus } from '@/types';
import { FileText, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/constants';

export function MyApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | ApplicationStatus>('all');
  const [withdrawApp, setWithdrawApp] = useState<Application | null>(null);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Fetch applications
  useEffect(() => {
    const fetchApplications = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await applicationsService.getMyApplications();
        setApplications(response.applications || []);
      } catch (err) {
        console.error('Failed to fetch applications:', err);
        setError('Failed to load your applications.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchApplications();
  }, []);

  const handleWithdraw = async () => {
    if (!withdrawApp) return;
    
    setIsWithdrawing(true);
    try {
      await applicationsService.withdraw(withdrawApp.id);
      // Update local state
      setApplications(prev => 
        prev.map(app => 
          app.id === withdrawApp.id 
            ? { ...app, status: 'withdrawn' as ApplicationStatus } 
            : app
        )
      );
      setWithdrawApp(null);
    } catch (err) {
      console.error('Failed to withdraw application:', err);
    } finally {
      setIsWithdrawing(false);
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

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">My Applications</h1>
        <p className="text-muted-foreground mt-1">
          Track the status of your project applications
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="text-center py-12">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full max-w-md" />
          <div className="grid gap-4 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-lg" />
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      {!isLoading && !error && (
        <>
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
                      variant="seeker"
                      onWithdraw={setWithdrawApp}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    {activeTab === 'all' 
                      ? "No applications yet" 
                      : `No ${activeTab} applications`}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    {activeTab === 'all'
                      ? "Start applying to projects to build your portfolio!"
                      : "Applications with this status will appear here."}
                  </p>
                  {activeTab === 'all' && (
                    <Button asChild>
                      <Link to={ROUTES.PROJECTS}>
                        <Search className="h-4 w-4 mr-2" />
                        Browse Projects
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Withdraw Confirmation Dialog */}
      <AlertDialog open={!!withdrawApp} onOpenChange={() => setWithdrawApp(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw Application</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to withdraw your application for "{withdrawApp?.project?.title}"? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isWithdrawing}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleWithdraw}
              disabled={isWithdrawing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isWithdrawing ? 'Withdrawing...' : 'Withdraw'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

