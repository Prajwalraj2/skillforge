/**
 * Register.tsx - Registration Page
 * 
 * User registration form with role selection (Seeker/Provider).
 * Connects to Go backend API for user registration.
 */

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores';
import { authService } from '@/services';
import { ROUTES, ROLES } from '@/config/constants';
import type { ApiErrorResponse } from '@/types';

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuthStore();
  
  // Get initial role from URL if provided (?role=provider)
  const initialRole = searchParams.get('role') === 'provider' ? ROLES.PROVIDER : ROLES.SEEKER;
  
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'seeker' | 'provider'>(initialRole);
  const [companyName, setCompanyName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (role === ROLES.PROVIDER && !companyName.trim()) {
      setError('Company name is required for providers');
      return;
    }

    setIsLoading(true);

    try {
      // Build registration data
      const registrationData = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        ...(role === ROLES.PROVIDER && { company_name: companyName.trim() }),
      };

      // Call real backend API
      const response = await authService.register(registrationData);
      
      // Extract data from response
      const { access_token, refresh_token, user } = response;
      
      // Store in Zustand (also persists to localStorage)
      login(user, access_token, refresh_token);
      
      // Navigate to appropriate dashboard
      const redirectPath = user.role === ROLES.PROVIDER 
        ? ROUTES.PROVIDER_DASHBOARD 
        : ROUTES.SEEKER_DASHBOARD;
      
      navigate(redirectPath, { replace: true });
      
    } catch (err) {
      const error = err as ApiErrorResponse;
      
      // Extract error message from API response
      const message = error.response?.data?.message 
        || error.response?.data?.error 
        || 'Registration failed. Please try again.';
      
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Create an account
        </h1>
        <p className="text-sm text-muted-foreground">
          Join SkillForge and start your journey
        </p>
      </div>

      {/* Role Selection */}
      <Tabs value={role} onValueChange={(v) => setRole(v as 'seeker' | 'provider')} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="seeker">I'm a Seeker</TabsTrigger>
          <TabsTrigger value="provider">I'm a Provider</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Role Description */}
      <p className="text-sm text-muted-foreground text-center">
        {role === ROLES.SEEKER 
          ? "Find projects to build your portfolio and gain experience"
          : "Post projects and find talented individuals for your team"
        }
      </p>

      {/* Error Message */}
      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950/50 rounded-lg">
          {error}
        </div>
      )}

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="email"
          />
        </div>

        {/* Company Name - Only for Providers */}
        {role === ROLES.PROVIDER && (
          <div className="space-y-2">
            <Label htmlFor="companyName">Company Name</Label>
            <Input
              id="companyName"
              type="text"
              placeholder="Acme Inc."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              disabled={isLoading}
              autoComplete="organization"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="new-password"
            minLength={8}
          />
          <p className="text-xs text-muted-foreground">
            Must be at least 8 characters
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm Password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="new-password"
          />
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      {/* Terms */}
      <p className="text-center text-xs text-muted-foreground">
        By creating an account, you agree to our{' '}
        <a href="#" className="text-primary hover:underline">Terms of Service</a>
        {' '}and{' '}
        <a href="#" className="text-primary hover:underline">Privacy Policy</a>
      </p>

      {/* Login Link */}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to={ROUTES.LOGIN} className="text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
