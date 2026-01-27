/**
 * ProjectsList.tsx - Browse Projects Page
 * 
 * Public page to browse all open projects.
 * Used by seekers to find opportunities.
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ProjectCard, ProjectFilters } from '@/components/projects';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { projectsService } from '@/services';
import type { Project, ProjectFilters as Filters } from '@/types';
import { useAuthStore } from '@/stores';
import { ROUTES, DEFAULT_PAGE_SIZE } from '@/config/constants';
import { Briefcase, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

export function ProjectsList() {
  const { isAuthenticated, user } = useAuthStore();
  
  // State
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<Filters>({
    page: 1,
    page_size: DEFAULT_PAGE_SIZE,
  });

  // Fetch projects
  useEffect(() => {
    const fetchProjects = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const response = await projectsService.list({
          ...filters,
          status: 'open', // Only show open projects
        });
        setProjects(response.projects || []);
        setTotalPages(Math.ceil((response.total || 0) / DEFAULT_PAGE_SIZE));
      } catch (err) {
        console.error('Failed to fetch projects:', err);
        setError('Failed to load projects. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjects();
  }, [filters]);

  const handleFiltersChange = (newFilters: Filters) => {
    setFilters(newFilters);
  };

  const handleClearFilters = () => {
    setFilters({ page: 1, page_size: DEFAULT_PAGE_SIZE });
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Browse Projects</h1>
          <p className="text-muted-foreground mt-1">
            Find meaningful projects to build your skills and portfolio
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Mobile filter toggle */}
          <Button
            variant="outline"
            className="md:hidden"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
          
          {/* Provider CTA */}
          {isAuthenticated && user?.role === 'provider' && (
            <Button asChild>
              <Link to={ROUTES.PROVIDER_PROJECT_NEW}>
                <Briefcase className="h-4 w-4 mr-2" />
                Post a Project
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Filters Sidebar */}
        <aside className={`
          md:w-64 md:flex-shrink-0
          ${showFilters ? 'block' : 'hidden md:block'}
        `}>
          <div className="sticky top-24 bg-card rounded-lg border p-4">
            <h2 className="font-semibold mb-4">Filters</h2>
            <ProjectFilters
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onClear={handleClearFilters}
            />
          </div>
        </aside>

        {/* Projects Grid */}
        <main className="flex-1">
          {/* Error State */}
          {error && (
            <div className="text-center py-12">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={() => setFilters({ ...filters })}>
                Try Again
              </Button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-48 w-full rounded-lg" />
                </div>
              ))}
            </div>
          )}

          {/* Projects Grid */}
          {!isLoading && !error && projects.length > 0 && (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                {projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(filters.page! - 1)}
                    disabled={filters.page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  
                  <span className="text-sm text-muted-foreground px-4">
                    Page {filters.page} of {totalPages}
                  </span>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(filters.page! + 1)}
                    disabled={filters.page === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Empty State */}
          {!isLoading && !error && projects.length === 0 && (
            <div className="text-center py-16">
              <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No projects found</h3>
              <p className="text-muted-foreground mb-4">
                {filters.category || filters.search
                  ? 'Try adjusting your filters to find more projects.'
                  : 'There are no open projects at the moment. Check back soon!'}
              </p>
              {(filters.category || filters.search) && (
                <Button variant="outline" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

