/**
 * PublicProfile.tsx - View Public Profile Page
 * 
 * Displays any user's public profile information.
 */

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { usersService } from '@/services';
import { ROUTES, USER_TIERS } from '@/config/constants';
import type { User } from '@/types';
import { 
  ArrowLeft, 
  MapPin, 
  Linkedin, 
  Github, 
  Globe, 
  Building2,
  Star,
  CheckCircle,
  Briefcase,
  Users,
  ExternalLink
} from 'lucide-react';

export function PublicProfile() {
  const { id } = useParams<{ id: string }>();
  
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!id) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const data = await usersService.getPublicProfile(id);
        setUser(data);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        setError('Profile not found');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [id]);

  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Skeleton className="h-8 w-32 mb-6" />
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start gap-6">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">Profile Not Found</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button asChild>
          <Link to={ROUTES.HOME}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Home
          </Link>
        </Button>
      </div>
    );
  }

  const isSeeker = user.role === 'seeker';
  const profile = isSeeker ? user.profile : user.provider_profile;
  const tierInfo = USER_TIERS[user.tier as keyof typeof USER_TIERS];

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      {/* Back Button */}
      <Button variant="ghost" className="mb-6" asChild>
        <Link to={ROUTES.HOME}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Link>
      </Button>

      {/* Profile Header */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={user.avatar} />
              <AvatarFallback className="text-2xl">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold">{user.name}</h1>
                {isSeeker && tierInfo && (
                  <Badge variant="secondary">
                    {tierInfo.label}
                  </Badge>
                )}
                {!isSeeker && user.provider_profile?.verified && (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                )}
              </div>
              
              {isSeeker && user.profile?.headline && (
                <p className="text-lg text-muted-foreground mb-2">
                  {user.profile.headline}
                </p>
              )}
              
              {!isSeeker && user.provider_profile?.company_name && (
                <p className="text-lg text-muted-foreground mb-2 flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  {user.provider_profile.company_name}
                </p>
              )}
              
              {/* Location */}
              {isSeeker && user.profile?.location && (
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {user.profile.location}
                </p>
              )}
              
              {/* Industry & Size for providers */}
              {!isSeeker && user.provider_profile && (
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {user.provider_profile.industry && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4" />
                      {user.provider_profile.industry}
                    </span>
                  )}
                  {user.provider_profile.company_size && (
                    <span className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {user.provider_profile.company_size}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bio / Description */}
      {((isSeeker && user.profile?.bio) || (!isSeeker && user.provider_profile?.description)) && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>About</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground whitespace-pre-wrap">
              {isSeeker ? user.profile?.bio : user.provider_profile?.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Skills (Seeker only) */}
      {isSeeker && user.profile?.skills && user.profile.skills.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {user.profile.skills.map((skill, index) => (
                <Badge key={index} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Links */}
      {isSeeker && user.profile && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {user.profile.linkedin_url && (
                <a
                  href={user.profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                >
                  <Linkedin className="h-5 w-5 text-[#0077B5]" />
                  LinkedIn
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {user.profile.github_url && (
                <a
                  href={user.profile.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                >
                  <Github className="h-5 w-5" />
                  GitHub
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {user.profile.portfolio_url && (
                <a
                  href={user.profile.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                >
                  <Globe className="h-5 w-5" />
                  Portfolio
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Provider Website */}
      {!isSeeker && user.provider_profile?.company_website && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Website</CardTitle>
          </CardHeader>
          <CardContent>
            <a
              href={user.provider_profile.company_website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
            >
              <Globe className="h-5 w-5" />
              {user.provider_profile.company_website}
              <ExternalLink className="h-3 w-3" />
            </a>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {isSeeker && user.profile && (
              <>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{user.profile.projects_completed}</div>
                  <div className="text-sm text-muted-foreground">Projects</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold flex items-center justify-center gap-1">
                    {user.profile.average_rating.toFixed(1)}
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                  </div>
                  <div className="text-sm text-muted-foreground">Rating</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{user.profile.total_reviews}</div>
                  <div className="text-sm text-muted-foreground">Reviews</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold capitalize">{user.tier}</div>
                  <div className="text-sm text-muted-foreground">Tier</div>
                </div>
              </>
            )}
            {!isSeeker && user.provider_profile && (
              <>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{user.provider_profile.projects_posted}</div>
                  <div className="text-sm text-muted-foreground">Projects</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{user.provider_profile.seekers_hired}</div>
                  <div className="text-sm text-muted-foreground">Hired</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold flex items-center justify-center gap-1">
                    {user.provider_profile.average_rating.toFixed(1)}
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                  </div>
                  <div className="text-sm text-muted-foreground">Rating</div>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <div className="text-2xl font-bold">{user.provider_profile.total_reviews}</div>
                  <div className="text-sm text-muted-foreground">Reviews</div>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

