'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Star,
  Send,
  XCircle,
  Building2,
  MapPin,
  Mail,
  Clock,
  ExternalLink,
  MoreHorizontal,
  AlertCircle
} from 'lucide-react';
import { UserJob } from '@/types';

const statusColors = {
  sent: 'bg-blue-100 text-blue-800',
  opened: 'bg-purple-100 text-purple-800',
  replied: 'bg-green-100 text-green-800',
  follow_up_due: 'bg-yellow-100 text-yellow-800',
  outreach_sent: 'bg-blue-100 text-blue-800',
};

const rejectionReasonLabels: Record<string, string> = {
  compensation_mismatch: 'Compensation',
  role_unclear: 'Role unclear',
  culture_concern: 'Culture',
  tech_mismatch: 'Tech stack',
  company_risk: 'Company risk',
  location_mismatch: 'Location',
  experience_mismatch: 'Experience level',
  other: 'Other',
};

export default function ApplicationsPage() {
  const [activeTab, setActiveTab] = useState('shortlisted');
  const [applications, setApplications] = useState<UserJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/applications?status=all');
      const result = await response.json();
      
      if (result.success) {
        setApplications(result.data || []);
      } else {
        setError(result.error || 'Failed to load applications');
      }
    } catch (err) {
      setError('Failed to load applications');
      console.error('Error loading applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  const shortlistedJobs = applications.filter((app) => app.status === 'shortlisted');
  const outreachJobs = applications.filter((app) => 
    ['outreach_sent', 'replied', 'interviewing'].includes(app.status)
  );
  const rejectedJobs = applications.filter((app) => app.status === 'rejected');

  if (error && !applications.length) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-2">Error loading applications</h3>
            <p className="text-muted-foreground text-center mb-4">{error}</p>
            <Button onClick={loadApplications}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="shortlisted" className="gap-2">
            <Star className="h-4 w-4" />
            Shortlisted
            <Badge variant="secondary" className="ml-1">
              {shortlistedJobs.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="outreach" className="gap-2">
            <Send className="h-4 w-4" />
            Outreach
            <Badge variant="secondary" className="ml-1">
              {outreachJobs.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="rejected" className="gap-2">
            <XCircle className="h-4 w-4" />
            Rejected
            <Badge variant="secondary" className="ml-1">
              {rejectedJobs.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* Shortlisted Tab */}
        <TabsContent value="shortlisted" className="mt-6">
          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : shortlistedJobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Star className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No shortlisted jobs yet</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Jobs you like will appear here. Start by scanning for opportunities.
                  </p>
                  <Button onClick={() => window.location.href = '/jobs'}>Scan Jobs</Button>
                </CardContent>
              </Card>
            ) : (
              shortlistedJobs.map((app) => {
                const job = app.job;
                if (!job) return null;
                
                return (
                  <Card key={app.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium">{job.title}</h3>
                          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                            {job.company && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {job.company.name}
                              </span>
                            )}
                            {job.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {job.location}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Added {formatDate(app.createdAt)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm">
                            <Mail className="mr-1 h-4 w-4" />
                            Find Contact
                          </Button>
                          {job.externalUrl && (
                            <Button size="sm" variant="ghost" asChild>
                              <a href={job.externalUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Outreach Tab */}
        <TabsContent value="outreach" className="mt-6">
          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : outreachJobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Send className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No outreach sent yet</h3>
                  <p className="text-muted-foreground text-center">
                    When you reach out to companies, they&apos;ll appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              outreachJobs.map((app) => {
                const job = app.job;
                if (!job) return null;
                
                return (
                  <Card key={app.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{job.title}</h3>
                            <Badge className={statusColors[app.status as keyof typeof statusColors]}>
                              {app.status === 'outreach_sent' && 'Sent'}
                              {app.status === 'replied' && 'Replied!'}
                              {app.status === 'interviewing' && 'Interviewing'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                            {job.company && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {job.company.name}
                              </span>
                            )}
                            {job.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {job.location}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Sent {formatDate(app.updatedAt)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {app.status === 'outreach_sent' && (
                            <Button size="sm" variant="outline">
                              Follow Up
                            </Button>
                          )}
                          {app.status === 'replied' && (
                            <Button size="sm">
                              View Thread
                            </Button>
                          )}
                          <Button size="sm" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Rejected Tab */}
        <TabsContent value="rejected" className="mt-6">
          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : rejectedJobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <XCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No rejected jobs</h3>
                  <p className="text-muted-foreground text-center">
                    Jobs you pass on will appear here for reference.
                  </p>
                </CardContent>
              </Card>
            ) : (
              rejectedJobs.map((app) => {
                const job = app.job;
                if (!job) return null;
                
                return (
                  <Card key={app.id} className="opacity-75">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium">{job.title}</h3>
                          <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                            {job.company && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {job.company.name}
                              </span>
                            )}
                            {job.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {job.location}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {app.rejectionReason && (
                            <Badge variant="outline">
                              {rejectionReasonLabels[app.rejectionReason] || 'Other'}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {formatDate(app.updatedAt)}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
