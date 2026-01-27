/**
 * CreateProject.tsx - Create New Project Page
 * 
 * Form for providers to create new projects.
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { projectsService } from '@/services';
import { PROJECT_CATEGORIES, USER_TIERS, ROUTES } from '@/config/constants';
import type { ProjectCategory, UserTier, CreateProjectData, ApiErrorResponse } from '@/types';
import { ArrowLeft, Plus, X, Loader2 } from 'lucide-react';

export function CreateProject() {
  const navigate = useNavigate();
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory | ''>('');
  const [durationWeeks, setDurationWeeks] = useState('4');
  const [hoursPerWeek, setHoursPerWeek] = useState('10');
  const [minTier, setMinTier] = useState<UserTier>('seedling');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [deliverableInput, setDeliverableInput] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState<string[]>([]);
  const [outcomeInput, setOutcomeInput] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Add item to array
  const addItem = (
    value: string, 
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    inputSetter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    const trimmed = value.trim();
    if (trimmed) {
      setter(prev => [...prev, trimmed]);
      inputSetter('');
    }
  };

  // Remove item from array
  const removeItem = (
    index: number, 
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(prev => prev.filter((_, i) => i !== index));
  };

  // Handle key press for adding items
  const handleKeyPress = (
    e: React.KeyboardEvent,
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    inputSetter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addItem(value, setter, inputSetter);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!category) {
      setError('Please select a category');
      return;
    }
    if (skills.length === 0) {
      setError('Please add at least one skill');
      return;
    }
    if (deliverables.length === 0) {
      setError('Please add at least one deliverable');
      return;
    }
    if (learningOutcomes.length === 0) {
      setError('Please add at least one learning outcome');
      return;
    }

    setIsLoading(true);

    try {
      const projectData: CreateProjectData = {
        title,
        description,
        category,
        duration_weeks: parseInt(durationWeeks),
        hours_per_week: parseInt(hoursPerWeek),
        min_tier: minTier,
        skills,
        deliverables,
        learning_outcomes: learningOutcomes,
      };

      await projectsService.create(projectData);
      
      // Navigate to provider's projects list after creation
      navigate(ROUTES.PROVIDER_PROJECTS);
    } catch (err) {
      const error = err as ApiErrorResponse;
      setError(error.response?.data?.message || 'Failed to create project');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" asChild>
        <Link to={ROUTES.PROVIDER_PROJECTS}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to My Projects
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Create New Project</CardTitle>
          <CardDescription>
            Post a meaningful project opportunity for seekers to apply to.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-6 p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Project Title *</Label>
              <Input
                id="title"
                placeholder="e.g., Build a React Dashboard for Analytics"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as ProjectCategory)}
                disabled={isLoading}
              >
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROJECT_CATEGORIES).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the project, its goals, and what the seeker will be working on..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                disabled={isLoading}
                rows={5}
              />
            </div>

            {/* Duration & Hours */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (weeks) *</Label>
                <Select
                  value={durationWeeks}
                  onValueChange={setDurationWeeks}
                  disabled={isLoading}
                >
                  <SelectTrigger id="duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((weeks) => (
                      <SelectItem key={weeks} value={String(weeks)}>
                        {weeks} {weeks === 1 ? 'week' : 'weeks'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="hours">Hours per Week *</Label>
                <Select
                  value={hoursPerWeek}
                  onValueChange={setHoursPerWeek}
                  disabled={isLoading}
                >
                  <SelectTrigger id="hours">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[5, 10, 15, 20, 25, 30, 40].map((hours) => (
                      <SelectItem key={hours} value={String(hours)}>
                        {hours} hours
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Minimum Tier */}
            <div className="space-y-2">
              <Label htmlFor="minTier">Minimum Seeker Tier</Label>
              <Select
                value={minTier}
                onValueChange={(v) => setMinTier(v as UserTier)}
                disabled={isLoading}
              >
                <SelectTrigger id="minTier">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(USER_TIERS).map(([value, { label, description }]) => (
                    <SelectItem key={value} value={value}>
                      {label} - {description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Higher tiers mean more experienced seekers, but fewer applicants.
              </p>
            </div>

            {/* Skills */}
            <div className="space-y-2">
              <Label>Skills Required *</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., React, TypeScript, REST APIs"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, skillInput, setSkills, setSkillInput)}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addItem(skillInput, setSkills, setSkillInput)}
                  disabled={isLoading}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-sm"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeItem(index, setSkills)}
                        className="hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Deliverables */}
            <div className="space-y-2">
              <Label>Deliverables *</Label>
              <p className="text-xs text-muted-foreground mb-2">
                What will the seeker produce by the end of this project?
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., Functional dashboard with charts"
                  value={deliverableInput}
                  onChange={(e) => setDeliverableInput(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, deliverableInput, setDeliverables, setDeliverableInput)}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addItem(deliverableInput, setDeliverables, setDeliverableInput)}
                  disabled={isLoading}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {deliverables.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {deliverables.map((item, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">• {item}</span>
                      <button
                        type="button"
                        onClick={() => removeItem(index, setDeliverables)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Learning Outcomes */}
            <div className="space-y-2">
              <Label>Learning Outcomes *</Label>
              <p className="text-xs text-muted-foreground mb-2">
                What skills will the seeker learn or improve?
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., React hooks & state management"
                  value={outcomeInput}
                  onChange={(e) => setOutcomeInput(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, outcomeInput, setLearningOutcomes, setOutcomeInput)}
                  disabled={isLoading}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addItem(outcomeInput, setLearningOutcomes, setOutcomeInput)}
                  disabled={isLoading}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {learningOutcomes.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {learningOutcomes.map((item, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">• {item}</span>
                      <button
                        type="button"
                        onClick={() => removeItem(index, setLearningOutcomes)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(ROUTES.PROVIDER_PROJECTS)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} className="flex-1">
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Project'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

