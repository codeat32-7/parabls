'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Star,
  Send,
  XCircle,
  Building2,
  MapPin,
  Mail,
  Clock,
  ExternalLink,
  MoreHorizontal
} from 'lucide-react';

// Mock data
const shortlistedJobs = [
  {
    id: '1',
    title: 'Senior Software Engineer',
    company: 'Stripe',
    location: 'Remote (US)',
    addedAt: '2 days ago',
    fitScore: 'strong_fit',
  },
  {
    id: '2',
    title: 'Staff Engineer - Platform',
    company: 'Razorpay',
    location: 'Bangalore (Hybrid)',
    addedAt: '5 days ago',
    fitScore: 'good_fit',
  },
];

const outreachJobs = [
  {
    id: '3',
    title: 'Engineering Lead',
    company: 'Freshworks',
    location: 'Chennai',
    contactName: 'Priya Sharma',
    contactTitle: 'Engineering Manager',
    status: 'sent',
    sentAt: '1 day ago',
  },
  {
    id: '4',
    title: 'Senior Backend Engineer',
    company: 'Zoho',
    location: 'Chennai',
    contactName: 'Raj Kumar',
    contactTitle: 'Tech Lead',
    status: 'replied',
    sentAt: '1 week ago',
  },
];

const rejectedJobs = [
  {
    id: '5',
    title: 'Junior Developer',
    company: 'TCS',
    location: 'Multiple',
    reason: 'experience_mismatch',
    rejectedAt: '3 days ago',
  },
  {
    id: '6',
    title: 'Full Stack Developer',
    company: 'Startup XYZ',
    location: 'Delhi',
    reason: 'company_risk',
    rejectedAt: '1 week ago',
  },
];

const statusColors = {
  sent: 'bg-blue-100 text-blue-800',
  opened: 'bg-purple-100 text-purple-800',
  replied: 'bg-green-100 text-green-800',
  follow_up_due: 'bg-yellow-100 text-yellow-800',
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
            {shortlistedJobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Star className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No shortlisted jobs yet</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Jobs you like will appear here. Start by scanning for opportunities.
                  </p>
                  <Button>Scan Jobs</Button>
                </CardContent>
              </Card>
            ) : (
              shortlistedJobs.map((job) => (
                <Card key={job.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium">{job.title}</h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {job.company}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Added {job.addedAt}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm">
                          <Mail className="mr-1 h-4 w-4" />
                          Find Contact
                        </Button>
                        <Button size="sm" variant="ghost" asChild>
                          <a href="#" target="_blank">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Outreach Tab */}
        <TabsContent value="outreach" className="mt-6">
          <div className="space-y-4">
            {outreachJobs.length === 0 ? (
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
              outreachJobs.map((job) => (
                <Card key={job.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{job.title}</h3>
                          <Badge className={statusColors[job.status as keyof typeof statusColors]}>
                            {job.status === 'sent' && 'Sent'}
                            {job.status === 'replied' && 'Replied!'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {job.company}
                          </span>
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {job.contactName} ({job.contactTitle})
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Sent {job.sentAt}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {job.status === 'sent' && (
                          <Button size="sm" variant="outline">
                            Follow Up
                          </Button>
                        )}
                        {job.status === 'replied' && (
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
              ))
            )}
          </div>
        </TabsContent>

        {/* Rejected Tab */}
        <TabsContent value="rejected" className="mt-6">
          <div className="space-y-4">
            {rejectedJobs.length === 0 ? (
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
              rejectedJobs.map((job) => (
                <Card key={job.id} className="opacity-75">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium">{job.title}</h3>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {job.company}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {job.location}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {rejectionReasonLabels[job.reason]}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {job.rejectedAt}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
