'use client';

import { useState } from 'react';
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
  RefreshCw
} from 'lucide-react';

// Mock data for demonstration
const mockJobs = [
  {
    id: '1',
    title: 'Senior Software Engineer',
    company: {
      name: 'Stripe',
      stage: 'Growth',
      location: 'San Francisco, CA',
    },
    location: 'Remote (US)',
    workMode: 'remote',
    postedAt: '3 days ago',
    fitScore: 'strong_fit',
    fitReasoning: 'Your payments experience at your current company directly matches. You exceed the 5-year requirement.',
    requiredSkills: ['Python', 'TypeScript', 'PostgreSQL', 'AWS'],
    matchedSkills: ['Python', 'TypeScript', 'PostgreSQL'],
    source: 'Greenhouse',
    externalUrl: 'https://stripe.com/jobs',
  },
  {
    id: '2',
    title: 'Staff Engineer - Platform',
    company: {
      name: 'Razorpay',
      stage: 'Series D',
      location: 'Bangalore, India',
    },
    location: 'Bangalore (Hybrid)',
    workMode: 'hybrid',
    postedAt: '1 week ago',
    fitScore: 'good_fit',
    fitReasoning: 'Strong technical match. The role requires more distributed systems experience than you currently have.',
    requiredSkills: ['Go', 'Kubernetes', 'Microservices', 'PostgreSQL'],
    matchedSkills: ['PostgreSQL', 'Microservices'],
    source: 'Lever',
    externalUrl: 'https://razorpay.com/careers',
  },
  {
    id: '3',
    title: 'Engineering Manager',
    company: {
      name: 'Freshworks',
      stage: 'Public',
      location: 'Chennai, India',
    },
    location: 'Chennai (Office)',
    workMode: 'office',
    postedAt: '2 weeks ago',
    fitScore: 'stretch',
    fitReasoning: 'You have the technical skills but limited people management experience. This would be a growth opportunity.',
    requiredSkills: ['Team Leadership', 'Agile', 'System Design', 'Stakeholder Management'],
    matchedSkills: ['System Design', 'Agile'],
    source: 'Greenhouse',
    externalUrl: 'https://freshworks.com/careers',
  },
];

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
  const [jobs, setJobs] = useState(mockJobs);

  const handleScan = async () => {
    setIsScanning(true);
    // Simulate scanning delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsScanning(false);
  };

  const handleShortlist = (jobId: string) => {
    console.log('Shortlisted:', jobId);
    // TODO: Implement shortlist functionality
  };

  const handleReject = (jobId: string) => {
    console.log('Rejected:', jobId);
    // TODO: Implement reject functionality
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Showing {jobs.length} jobs matching your criteria
          </p>
        </div>
        <Button onClick={handleScan} disabled={isScanning}>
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
        {isScanning ? (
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
        ) : (
          jobs.map((job) => {
            const fitConfig = fitScoreConfig[job.fitScore as keyof typeof fitScoreConfig];
            return (
              <Card key={job.id} className="overflow-hidden">
                <CardContent className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{job.title}</h3>
                      <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                        <Building2 className="h-4 w-4" />
                        <span>{job.company.name}</span>
                        <span className="text-xs">•</span>
                        <span className="text-xs">{job.company.stage}</span>
                      </div>
                    </div>
                    <Badge className={fitConfig.color} variant="outline">
                      {fitConfig.icon} {fitConfig.label}
                    </Badge>
                  </div>

                  {/* Fit Reasoning */}
                  <div className="bg-muted/50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">AI Analysis: </span>
                      {job.fitReasoning}
                    </p>
                  </div>

                  {/* Details */}
                  <div className="flex flex-wrap gap-4 mb-4 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {job.location}
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      {job.postedAt}
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Briefcase className="h-4 w-4" />
                      {job.source}
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-2">Required Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {job.requiredSkills.map((skill) => (
                        <Badge
                          key={skill}
                          variant={job.matchedSkills.includes(skill) ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {job.matchedSkills.includes(skill) && '✓ '}
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleShortlist(job.id)}
                      >
                        <ThumbsUp className="mr-1 h-4 w-4" />
                        Shortlist
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(job.id)}
                      >
                        <ThumbsDown className="mr-1 h-4 w-4" />
                        Not Interested
                      </Button>
                    </div>
                    <Button size="sm" variant="ghost" asChild>
                      <a href={job.externalUrl} target="_blank" rel="noopener noreferrer">
                        View Job
                        <ExternalLink className="ml-1 h-4 w-4" />
                      </a>
                    </Button>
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
