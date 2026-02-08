'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  AlertCircle,
  Plus,
  X,
  LayoutList,
  Brain,
  Filter,
  RotateCw,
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

const FIT_ORDER: Record<string, number> = {
  strong_fit: 0,
  good_fit: 1,
  stretch: 2,
  poor_fit: 3,
};
function fitSortOrder(score: string | null | undefined): number {
  return FIT_ORDER[score ?? ''] ?? 4;
}

type ProfileSlice = { dailyWork: string; yearsExperience: number | null; targetTitles: string[] };

const PAGE_SIZE_ALL = 50;
const PAGE_SIZE_INTELLIGENCE = 10;

interface PipelineStateData {
  status: string;
  cheapProcessed: number;
  cheapPassed: number;
  mediumProcessed: number;
  mediumPassed: number;
  expensiveProcessed: number;
  intelligencePushed: number;
}

function JobsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isScanning, setIsScanning] = useState(false);
  const [isRerunning, setIsRerunning] = useState(false);
  const [jobs, setJobs] = useState<JobWithUserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [criteriaComplete, setCriteriaComplete] = useState<boolean | null>(null);
  const [profileSlice, setProfileSlice] = useState<ProfileSlice | null>(null);
  const [quickSetupOpen, setQuickSetupOpen] = useState(false);
  const [quickSetupSaving, setQuickSetupSaving] = useState(false);
  const [quickSetupTargetTitles, setQuickSetupTargetTitles] = useState<string[]>([]);
  const [quickSetupNewTitle, setQuickSetupNewTitle] = useState('');
  const [quickSetupDailyWork, setQuickSetupDailyWork] = useState('');
  const [quickSetupYears, setQuickSetupYears] = useState<string>('');
  // All jobs tab
  const [allJobs, setAllJobs] = useState<JobWithUserData[]>([]);
  const [allOffset, setAllOffset] = useState(0);
  const [allHasMore, setAllHasMore] = useState(true);
  const [allLoading, setAllLoading] = useState(false);
  // Intelligence tab
  const [intelligenceJobs, setIntelligenceJobs] = useState<JobWithUserData[]>([]);
  const [intelligenceOffset, setIntelligenceOffset] = useState(0);
  const [intelligenceHasMore, setIntelligenceHasMore] = useState(true);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  // Pipeline tab
  const [pipelineState, setPipelineState] = useState<PipelineStateData | null>(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [pipelineMediumJobs, setPipelineMediumJobs] = useState<Job[]>([]);
  const [pipelineMediumJobsLoading, setPipelineMediumJobsLoading] = useState(false);

  useEffect(() => {
    loadJobs();
    loadCriteriaStatus();
    loadIntelligenceJobs(0, false);
    loadAllJobs(0, false);
  }, []);

  useEffect(() => {
    loadPipelineState();
  }, []);

  const hasTriggeredRerunFromUrl = useRef(false);

  const runRerun = async () => {
    if (criteriaComplete === false) {
      openQuickSetup();
      return;
    }
    setIsRerunning(true);
    setError(null);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rerun: true }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Rerun failed');
      } else {
        setError(null);
      }
    } catch (err) {
      setError('Rerun failed');
      console.error(err);
    } finally {
      setIsRerunning(false);
      loadJobs();
      loadAllJobs(0, false);
      loadIntelligenceJobs(0, false);
      loadPipelineState();
    }
  };

  // When landing with ?rerun=1 (e.g. from criteria page "Yes, rerun"), trigger rerun once and clear param
  useEffect(() => {
    if (searchParams.get('rerun') === '1' && !hasTriggeredRerunFromUrl.current) {
      hasTriggeredRerunFromUrl.current = true;
      router.replace('/jobs', { scroll: false });
      runRerun();
    }
  }, [searchParams]);

  const loadCriteriaStatus = async () => {
    try {
      const response = await fetch('/api/criteria');
      const result = await response.json();
      if (result.success) {
        setCriteriaComplete(result.criteriaComplete ?? false);
        setProfileSlice(result.profileSlice ?? null);
      }
    } catch {
      setCriteriaComplete(false);
    }
  };

  const loadJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/jobs?view=all&offset=0&limit=' + PAGE_SIZE_ALL);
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

  const loadAllJobs = async (offset = 0, append = false) => {
    try {
      setAllLoading(true);
      const response = await fetch(
        `/api/jobs?view=all&offset=${offset}&limit=${PAGE_SIZE_ALL}`
      );
      const result = await response.json();
      if (result.success) {
        const list = result.data || [];
        if (append) setAllJobs((prev) => [...prev, ...list]);
        else setAllJobs(list);
        setAllHasMore(list.length === PAGE_SIZE_ALL);
        setAllOffset(offset + list.length);
      }
    } catch (err) {
      console.error('Error loading all jobs:', err);
    } finally {
      setAllLoading(false);
    }
  };

  const loadIntelligenceJobs = async (offset = 0, append = false) => {
    try {
      setIntelligenceLoading(true);
      const response = await fetch(
        `/api/jobs?view=intelligence&offset=${offset}&limit=${PAGE_SIZE_INTELLIGENCE}`
      );
      const result = await response.json();
      if (result.success) {
        const list = result.data || [];
        if (append) setIntelligenceJobs((prev) => [...prev, ...list]);
        else setIntelligenceJobs(list);
        setIntelligenceHasMore(list.length === PAGE_SIZE_INTELLIGENCE);
        setIntelligenceOffset(offset + list.length);
      }
    } catch (err) {
      console.error('Error loading intelligence jobs:', err);
    } finally {
      setIntelligenceLoading(false);
    }
  };

  const loadPipelineState = async () => {
    try {
      setPipelineLoading(true);
      const response = await fetch('/api/pipeline/state');
      const result = await response.json();
      if (result.success && result.data) {
        setPipelineState(result.data);
      } else {
        setPipelineState({
          status: 'idle',
          cheapProcessed: 0,
          cheapPassed: 0,
          mediumProcessed: 0,
          mediumPassed: 0,
          expensiveProcessed: 0,
          intelligencePushed: 0,
        });
      }
    } catch (err) {
      console.error('Error loading pipeline state:', err);
      setPipelineState(null);
    } finally {
      setPipelineLoading(false);
    }
  };

  const loadPipelineMediumJobs = async () => {
    try {
      setPipelineMediumJobsLoading(true);
      const response = await fetch('/api/pipeline/jobs?stage=medium');
      const result = await response.json();
      if (result.success) {
        setPipelineMediumJobs(result.data ?? []);
      } else {
        setPipelineMediumJobs([]);
      }
    } catch (err) {
      console.error('Error loading pipeline medium jobs:', err);
      setPipelineMediumJobs([]);
    } finally {
      setPipelineMediumJobsLoading(false);
    }
  };

  const openQuickSetup = () => {
    if (profileSlice) {
      setQuickSetupTargetTitles(profileSlice.targetTitles ?? []);
      setQuickSetupDailyWork(profileSlice.dailyWork ?? '');
      setQuickSetupYears(profileSlice.yearsExperience != null ? String(profileSlice.yearsExperience) : '');
    } else {
      setQuickSetupTargetTitles([]);
      setQuickSetupDailyWork('');
      setQuickSetupYears('');
    }
    setQuickSetupOpen(true);
  };

  const saveQuickSetup = async () => {
    const titles = quickSetupTargetTitles.filter(Boolean);
    const dailyWork = quickSetupDailyWork.trim();
    const years = quickSetupYears.trim() === '' ? null : parseInt(quickSetupYears, 10);
    if (titles.length === 0 || !dailyWork || years == null || isNaN(years) || years < 0) return;
    setQuickSetupSaving(true);
    try {
      await fetch('/api/criteria', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetTitles: titles }),
      });
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dailyWork, yearsExperience: years }),
      });
      setCriteriaComplete(true);
      setQuickSetupOpen(false);
      await loadCriteriaStatus();
      await runScan();
    } catch (err) {
      console.error('Quick setup save failed', err);
    } finally {
      setQuickSetupSaving(false);
    }
  };

  const runScan = async () => {
    setIsScanning(true);
    try {
      const res = await fetch('/api/jobs', { method: 'POST' });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Scan failed');
      } else {
        setError(null);
      }
    } catch (err) {
      setError('Failed to scan jobs');
      console.error(err);
    } finally {
      setIsScanning(false);
      loadJobs();
      loadAllJobs(0, false);
      loadIntelligenceJobs(0, false);
      loadPipelineState();
    }
  };

  const handleScan = async () => {
    if (criteriaComplete === false) {
      openQuickSetup();
      return;
    }
    await runScan();
  };

  const addQuickSetupTitle = () => {
    const t = quickSetupNewTitle.trim();
    if (t) {
      setQuickSetupTargetTitles((prev) => [...prev, t]);
      setQuickSetupNewTitle('');
    }
  };

  const removeQuickSetupTitle = (index: number) => {
    setQuickSetupTargetTitles((prev) => prev.filter((_, i) => i !== index));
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

  const formatDate = (date: Date | string | null) => {
    if (date == null) return 'Unknown';
    const d = typeof date === 'string' ? new Date(date) : date;
    const ts = d.getTime();
    if (Number.isNaN(ts)) return 'Unknown';
    const now = new Date();
    const diffMs = now.getTime() - ts;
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

  const canSubmitQuickSetup =
    quickSetupTargetTitles.length > 0 &&
    quickSetupDailyWork.trim() &&
    quickSetupYears.trim() !== '' &&
    !isNaN(parseInt(quickSetupYears, 10)) &&
    parseInt(quickSetupYears, 10) >= 0;

  return (
    <div className="space-y-6">
      {/* Quick Setup modal when criteria incomplete */}
      <Dialog open={quickSetupOpen} onOpenChange={setQuickSetupOpen}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>Complete your criteria to scan</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Add a role or two, what you do day to day, and years of experience so we can match you better.
            </p>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Target roles</label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="e.g. Product Manager"
                  value={quickSetupNewTitle}
                  onChange={(e) => setQuickSetupNewTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addQuickSetupTitle())}
                />
                <Button type="button" size="sm" variant="secondary" onClick={addQuickSetupTitle}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {quickSetupTargetTitles.map((title, i) => (
                  <Badge key={i} variant="secondary" className="gap-1">
                    {title}
                    <button type="button" onClick={() => removeQuickSetupTitle(i)} aria-label={`Remove ${title}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">What does your typical day look like?</label>
              <Textarea
                placeholder="e.g. Meetings with eng and design, roadmap planning, writing specs..."
                value={quickSetupDailyWork}
                onChange={(e) => setQuickSetupDailyWork(e.target.value)}
                rows={3}
                className="mt-1 resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Years of experience</label>
              <Input
                type="number"
                min={0}
                placeholder="e.g. 5"
                value={quickSetupYears}
                onChange={(e) => setQuickSetupYears(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setQuickSetupOpen(false)} disabled={quickSetupSaving}>
                Cancel
              </Button>
              <Button onClick={saveQuickSetup} disabled={!canSubmitQuickSetup || quickSetupSaving}>
                {quickSetupSaving ? 'Saving...' : 'Save & Scan'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Action Bar */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading jobs...' : 'Jobs and pipeline'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleScan}
            disabled={isScanning || isRerunning || loading}
            title={isRerunning ? 'Rerun in progress' : undefined}
          >
            {isScanning ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                {pipelineState?.status && pipelineState.status !== 'idle' ? 'Continuing...' : 'Scanning...'}
              </>
            ) : isRerunning ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Rerunning...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                {pipelineState?.status && pipelineState.status !== 'idle' ? 'Continue pipeline' : 'Scan Jobs'}
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={runRerun}
            disabled={isScanning || isRerunning || loading || criteriaComplete === false}
            title={criteriaComplete === false ? 'Complete criteria first' : 'Run pipeline again with current criteria (no ATS sync)'}
          >
            {isRerunning ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Rerunning...
              </>
            ) : (
              <>
                <RotateCw className="mr-2 h-4 w-4" />
                Rerun scan
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="intelligence" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="all" onClick={() => allJobs.length === 0 && loadAllJobs(0, false)}>
            <LayoutList className="mr-2 h-4 w-4" />
            All jobs
          </TabsTrigger>
          <TabsTrigger value="intelligence" onClick={() => intelligenceJobs.length === 0 && loadIntelligenceJobs(0, false)}>
            <Brain className="mr-2 h-4 w-4" />
            Intelligence
          </TabsTrigger>
          <TabsTrigger value="pipeline" onClick={() => loadPipelineState()}>
            <Filter className="mr-2 h-4 w-4" />
            Pipeline
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <div className="space-y-4">
            {allLoading && allJobs.length === 0 ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-5 w-64" />
                    <Skeleton className="h-4 w-48 mt-2" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <>
                <div className="space-y-2">
                  {allJobs.map((job) => (
                    <Card key={job.id}>
                      <CardContent className="p-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">{job.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {job.location ?? '—'} · {job.workMode ?? '—'} · {job.source}
                          </p>
                        </div>
                        {job.externalUrl && (
                          <Button size="sm" variant="ghost" asChild>
                            <a href={job.externalUrl} target="_blank" rel="noopener noreferrer">
                              View <ExternalLink className="ml-1 h-3 w-3" />
                            </a>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {allHasMore && (
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={allLoading}
                    onClick={() => loadAllJobs(allOffset, true)}
                  >
                    {allLoading ? 'Loading...' : 'Load more'}
                  </Button>
                )}
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="intelligence" className="mt-4">
      {/* Job Cards (Intelligence) */}
      <div className="space-y-4">
        {intelligenceLoading && intelligenceJobs.length === 0 ? (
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
        ) : intelligenceJobs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Brain className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Intelligence jobs yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Run a scan; strong and good fits will appear here.
              </p>
              <div className="flex gap-2">
                <Button onClick={handleScan} disabled={criteriaComplete === false}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Scan Jobs
                </Button>
                <Button
                  variant="outline"
                  onClick={runRerun}
                  disabled={isScanning || isRerunning || loading || criteriaComplete === false}
                >
                  <RotateCw className="mr-2 h-4 w-4" />
                  Rerun scan
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          [...intelligenceJobs]
            .sort((a, b) => fitSortOrder(a.fitScore) - fitSortOrder(b.fitScore))
            .map((job) => {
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
                  {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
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
                {intelligenceHasMore && intelligenceJobs.length > 0 && (
                  <Button
                    variant="outline"
                    className="w-full mt-4"
                    disabled={intelligenceLoading}
                    onClick={() => loadIntelligenceJobs(intelligenceOffset, true)}
                  >
                    {intelligenceLoading ? 'Loading...' : 'Load more'}
                  </Button>
                )}
      </div>
        </TabsContent>

        <TabsContent value="pipeline" className="mt-4">
          <Card>
            <CardContent className="p-6">
              {pipelineLoading ? (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading pipeline state...
                </div>
              ) : pipelineState ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Funnel from last run. Status: <strong>{pipelineState.status}</strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-lg">
                    <span className="rounded-md bg-muted px-3 py-1">
                      Jobs: {pipelineState.cheapProcessed}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="rounded-md bg-muted px-3 py-1">
                      Cheap passed: {pipelineState.cheapPassed}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="rounded-md bg-muted px-3 py-1">
                      Medium passed: {pipelineState.mediumPassed}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="rounded-md bg-primary/10 px-3 py-1 font-medium">
                      On Intelligence: {pipelineState.intelligencePushed}
                    </span>
                  </div>
                  {pipelineState.mediumPassed > 0 && (
                    <div className="pt-4 border-t mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pipelineMediumJobsLoading}
                        onClick={loadPipelineMediumJobs}
                      >
                        {pipelineMediumJobsLoading ? (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                            Loading...
                          </>
                        ) : pipelineMediumJobs.length > 0 ? (
                          'Refresh list'
                        ) : (
                          `View medium-passed jobs (${pipelineState.mediumPassed})`
                        )}
                      </Button>
                      {pipelineMediumJobs.length > 0 && (
                        <div className="mt-4 space-y-2 max-h-80 overflow-y-auto">
                          {pipelineMediumJobs.map((job) => (
                            <Card key={job.id}>
                              <CardContent className="p-3 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-medium text-sm">{job.title}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {job.location ?? '—'} · {job.workMode ?? '—'} · {job.source}
                                  </p>
                                </div>
                                {job.externalUrl && (
                                  <Button size="sm" variant="ghost" asChild>
                                    <a href={job.externalUrl} target="_blank" rel="noopener noreferrer">
                                      View <ExternalLink className="ml-1 h-3 w-3" />
                                    </a>
                                  </Button>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">No pipeline state yet. Run a scan.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        </Tabs>
    </div>
  );
}

function JobsPageFallback() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-24" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<JobsPageFallback />}>
      <JobsPageContent />
    </Suspense>
  );
}
