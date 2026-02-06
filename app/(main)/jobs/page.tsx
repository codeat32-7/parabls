'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Briefcase, 
  MapPin, 
  Building2, 
  Clock, 
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { Job } from '@/types';

interface JobWithUserData extends Job {
  status?: string | null;
  fitScore?: string | null;
  fitReasoning?: string | null;
  skillMatch?: { matched: string[]; missing: string[] } | null;
}

const fitScoreConfig = {
  strong_fit: {
    label: 'Strong Fit',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: '🎯',
  },
  good_fit: {
    label: 'Good Fit',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: '✓',
  },
  stretch: {
    label: 'Stretch',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: '↗',
  },
  poor_fit: {
    label: 'Poor Fit',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: '✗',
  },
};

export default function JobsPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [jobs, setJobs] = useState<JobWithUserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/jobs');
      const result = await response.json();
      
      if (result.success) {
        setJobs(result.data || []);
      } else {
        setError(result.error || 'Failed to load jobs');
      }
    } catch (err) {
      setError('Failed to load jobs');
      console.error('Error loading jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    setIsScanning(true);
    // TODO: Implement actual job scanning
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsScanning(false);
    loadJobs(); // Refresh after scan
  };

  const handleShortlist = async (jobId: string) => {
    try {
      const response = await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: 'shortlisted' }),
      });
      
      if (response.ok) {
        loadJobs(); // Refresh to show updated status
      }
    } catch (err) {
      console.error('Failed to shortlist job:', err);
    }
  };

  const handleReject = async (jobId: string) => {
    try {
      const response = await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: 'rejected' }),
      });
      
      if (response.ok) {
        loadJobs(); // Refresh to show updated status
      }
    } catch (err) {
      console.error('Failed to reject job:', err);
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'Unknown';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  if (error) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-2">Error loading jobs</h3>
            <p className="text-muted-foreground text-center mb-4">{error}</p>
            <Button onClick={loadJobs}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading jobs...' : `Showing ${jobs.length} jobs matching your criteria`}
          </p>
        </div>
        <Button onClick={handleScan} disabled={isScanning || loading}>
          {isScanning ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Scan Jobs
            </>
          )}
        </Button>
      </div>

      {/* Job Cards */}
      <div className="space-y-4">
        {loading || isScanning ? (
          // Loading skeletons
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-48" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                    <Skeleton className="h-6 w-24" />
                  </div>
                  <Skeleton className="h-16 w-full" />
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : jobs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No jobs found</h3>
              <p className="text-muted-foreground text-center mb-4">
                Start by scanning for jobs or updating your search criteria.
              </p>
              <Button onClick={handleScan}>
                <Sparkles className="mr-2 h-4 w-4" />
                Scan Jobs
              </Button>
            </CardContent>
          </Card>
        ) : (
          jobs.map((job) => {
            const fitConfig = job.fitScore
              ? fitScoreConfig[job.fitScore as keyof typeof fitScoreConfig]
              : null;
            const matchedSkills = job.skillMatch?.matched || [];
            
            return (
              <Card key={job.id} className="overflow-hidden">
                <CardContent className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{job.title}</h3>
                      {job.company && (
                        <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                          <Building2 className="h-4 w-4" />
                          <span>{job.company.name}</span>
                          {job.company.stage && (
                            <>
                              <span className="text-xs">•</span>
                              <span className="text-xs">{job.company.stage}</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    {fitConfig && (
                      <Badge className={fitConfig.color} variant="outline">
                        {fitConfig.icon} {fitConfig.label}
                      </Badge>
                    )}
                  </div>

                  {/* Fit Reasoning */}
                  {job.fitReasoning && (
                    <div className="bg-muted/50 rounded-lg p-3 mb-4">
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">AI Analysis: </span>
                        {job.fitReasoning}
                      </p>
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex flex-wrap gap-4 mb-4 text-sm">
                    {job.location && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {job.location}
                      </div>
                    )}
                    {job.postedAt && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {formatDate(job.postedAt)}
                      </div>
                    )}
                    {job.source && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Briefcase className="h-4 w-4" />
                        {job.source}
                      </div>
                    )}
                  </div>

                  {/* Skills */}
                  {job.requiredSkills && job.requiredSkills.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs text-muted-foreground mb-2">Required Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {job.requiredSkills.map((skill) => (
                          <Badge
                            key={skill}
                            variant={matchedSkills.includes(skill) ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {matchedSkills.includes(skill) && '✓ '}
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleShortlist(job.id)}
                        disabled={job.status === 'shortlisted'}
                      >
                        <ThumbsUp className="mr-1 h-4 w-4" />
                        {job.status === 'shortlisted' ? 'Shortlisted' : 'Shortlist'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(job.id)}
                        disabled={job.status === 'rejected'}
                      >
                        <ThumbsDown className="mr-1 h-4 w-4" />
                        {job.status === 'rejected' ? 'Rejected' : 'Not Interested'}
                      </Button>
                    </div>
                    {job.externalUrl && (
                      <Button size="sm" variant="ghost" asChild>
                        <a href={job.externalUrl} target="_blank" rel="noopener noreferrer">
                          View Job
                          <ExternalLink className="ml-1 h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
