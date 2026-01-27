/**
 * ApplyModal.tsx - Application Modal Component
 * 
 * Modal dialog for seekers to apply to a project.
 */

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { applicationsService } from '@/services';
import type { Project, ApiErrorResponse } from '@/types';
import { Loader2, Plus, X, Send } from 'lucide-react';

interface ApplyModalProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ApplyModal({ project, open, onOpenChange, onSuccess }: ApplyModalProps) {
  const [coverLetter, setCoverLetter] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState<string[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const addLink = () => {
    const trimmed = linkInput.trim();
    if (trimmed && !portfolioLinks.includes(trimmed)) {
      setPortfolioLinks([...portfolioLinks, trimmed]);
      setLinkInput('');
    }
  };

  const removeLink = (index: number) => {
    setPortfolioLinks(portfolioLinks.filter((_, i) => i !== index));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addLink();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!coverLetter.trim()) {
      setError('Please write a cover letter explaining why you want this project.');
      return;
    }

    setIsLoading(true);

    try {
      await applicationsService.apply({
        project_id: project.id,
        cover_letter: coverLetter,
        portfolio_links: portfolioLinks.length > 0 ? portfolioLinks : undefined,
      });

      // Reset form
      setCoverLetter('');
      setPortfolioLinks([]);
      setLinkInput('');
      
      // Close modal and notify parent
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      const error = err as ApiErrorResponse;
      setError(error.response?.data?.message || 'Failed to submit application');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply to Project</DialogTitle>
          <DialogDescription>
            {project.title}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Cover Letter */}
            <div className="space-y-2">
              <Label htmlFor="coverLetter">
                Cover Letter <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="coverLetter"
                placeholder="Tell the provider why you're interested in this project, what skills you'll bring, and what you hope to learn..."
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                disabled={isLoading}
                rows={6}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                A good cover letter helps you stand out! Mention specific skills and your motivation.
              </p>
            </div>

            {/* Portfolio Links */}
            <div className="space-y-2">
              <Label htmlFor="portfolioLink">
                Portfolio Links (optional)
              </Label>
              <div className="flex gap-2">
                <Input
                  id="portfolioLink"
                  placeholder="https://github.com/your-project"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={addLink}
                  disabled={isLoading || !linkInput.trim()}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {portfolioLinks.length > 0 && (
                <div className="space-y-1">
                  {portfolioLinks.map((link, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm bg-muted/50 rounded px-2 py-1"
                    >
                      <span className="flex-1 truncate">{link}</span>
                      <button
                        type="button"
                        onClick={() => removeLink(index)}
                        className="text-muted-foreground hover:text-destructive"
                        disabled={isLoading}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Add links to relevant projects, GitHub repos, or your portfolio website.
              </p>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Submit Application
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

