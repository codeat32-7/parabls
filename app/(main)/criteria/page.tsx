'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  Briefcase,
  MapPin,
  Target,
  ShieldOff,
  Plus,
  X,
  AlertCircle,
  Pencil,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import { WORK_MODE_OPTIONS } from '@/lib/constants';
import { ScanCriteria, type WorkMode } from '@/types';
import type { CriteriaSummaries } from '@/lib/ai/summaries';

const defaultCriteria: Partial<ScanCriteria> = {
  targetTitles: [],
  includeKeywords: [],
  excludeKeywords: [],
  roleLevels: [],
  timeWindowDays: 30,
  locations: [],
  workModes: [],
  industries: [],
};

const FALLBACK = 'Not specified yet';
const CRITERIA_MAPPED_KEY = 'parablr_criteria_mapped';

function isMapped(result: { data?: Partial<ScanCriteria> | null; summaries?: CriteriaSummaries | null }) {
  const data = result.data;
  const sum = result.summaries;
  const hasTitles = (data?.targetTitles?.length ?? 0) > 0;
  const hasNonFallbackSummary = sum && Object.values(sum).some((v) => v && String(v).trim() !== FALLBACK);
  return hasTitles || !!hasNonFallbackSummary;
}

const STORY_SECTIONS: {
  key: keyof CriteriaSummaries;
  title: string;
  icon: typeof Briefcase;
  nudge: string;
}[] = [
  { key: 'lookingFor', title: "What you're looking for", icon: Briefcase, nudge: 'Add a role or two so we can match you better.' },
  { key: 'whereAndHow', title: 'Where and how you want to work', icon: MapPin, nudge: 'What does your typical day look like? Add locations and work mode.' },
  { key: 'optimizingFor', title: "What you're optimizing for", icon: Target, nudge: 'What matters most—growth, stability, flexibility?' },
  { key: 'avoid', title: 'What you want to avoid', icon: ShieldOff, nudge: 'Anything you want to avoid? Add keywords or deal-breakers.' },
];

export default function CriteriaPage() {
  const router = useRouter();
  const [criteria, setCriteria] = useState<Partial<ScanCriteria>>(defaultCriteria);
  const [summaries, setSummaries] = useState<CriteriaSummaries | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMappingScreen, setShowMappingScreen] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRerunDialog, setShowRerunDialog] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');

  const [editingSection, setEditingSection] = useState<keyof CriteriaSummaries | null>(null);
  const [editMessages, setEditMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [editInput, setEditInput] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    const alreadyMapped = typeof window !== 'undefined' && sessionStorage.getItem(CRITERIA_MAPPED_KEY) === '1';
    if (alreadyMapped) {
      setShowMappingScreen(false);
      loadCriteria(true);
    } else {
      loadCriteria();
    }
  }, []);

  // After first load, if we have no criteria data yet (e.g. just signed up, DB still syncing), poll a few times
  const [pollCount, setPollCount] = useState(0);
  useEffect(() => {
    if (!loading && !error && !criteria.targetTitles?.length && (summaries == null || Object.values(summaries).every((s) => !s || s === FALLBACK))) {
      const maxPolls = 3;
      if (pollCount < maxPolls) {
        const t = setTimeout(() => {
          loadCriteria(true);
          setPollCount((c) => c + 1);
        }, 2000);
        return () => clearTimeout(t);
      }
    }
  }, [loading, error, criteria.targetTitles, summaries, pollCount]);

  const loadCriteria = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const response = await fetch('/api/criteria');
      const result = await response.json();

      if (result.success) {
        if (result.data) {
          setCriteria({ ...defaultCriteria, ...result.data });
        } else {
          setCriteria(defaultCriteria);
        }
        setSummaries(result.summaries ?? null);
        if (isMapped(result)) {
          if (typeof window !== 'undefined') sessionStorage.setItem(CRITERIA_MAPPED_KEY, '1');
          setShowMappingScreen(false);
        }
      } else {
        setError(result.error || 'Failed to load criteria');
      }
    } catch (err) {
      setError('Failed to load criteria');
      console.error('Error loading criteria:', err);
    } finally {
      setLoading(false);
    }
  };

  const saveAndRefresh = async (updates: Partial<ScanCriteria>) => {
    const next = { ...criteria, ...updates };
    setCriteria(next);
    try {
      setSaving(true);
      setError(null);
      const response = await fetch('/api/criteria', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const result = await response.json();
      if (result.success) {
        await loadCriteria(true);
        setShowRerunDialog(true);
      } else {
        setError(result.error || 'Failed to save');
      }
    } catch (err) {
      setError('Failed to save');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const addItem = (field: keyof ScanCriteria, value: string) => {
    if (!value.trim()) return;
    const current = (criteria[field] as string[]) || [];
    const updated = [...current, value.trim()];
    saveAndRefresh({ [field]: updated });
    if (field === 'targetTitles') setNewTitle('');
    if (field === 'locations') setNewLocation('');
  };

  const removeItem = (field: keyof ScanCriteria, index: number) => {
    const current = (criteria[field] as string[]) || [];
    saveAndRefresh({ [field]: current.filter((_, i) => i !== index) });
  };

  const toggleWorkMode = (value: string) => {
    const arr = (criteria.workModes as string[]) || [];
    const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
    saveAndRefresh({ workModes: next as WorkMode[] });
  };

  const openEdit = (section: keyof CriteriaSummaries) => {
    setEditingSection(section);
    setEditMessages([]);
    setEditInput('');
  };

  const closeEdit = () => {
    setEditingSection(null);
    setEditMessages([]);
    setEditInput('');
  };

  const sendEditMessage = async () => {
    const text = editInput.trim();
    if (!text || !editingSection || editLoading) return;

    const userMessage = { role: 'user' as const, content: text };
    const nextMessages = [...editMessages, userMessage];
    setEditMessages(nextMessages);
    setEditInput('');
    setEditLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/criteria/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section: editingSection, messages: nextMessages }),
      });
      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Edit failed');
        setEditLoading(false);
        return;
      }

      if (result.type === 'question') {
        setEditMessages((prev) => [...prev, { role: 'assistant', content: result.message || 'What would you like to change?' }]);
      } else if (result.type === 'applied' && result.summaries) {
        setSummaries(result.summaries);
        await loadCriteria(true);
        closeEdit();
        setShowRerunDialog(true);
      }
    } catch (err) {
      setError('Failed to save edit');
      console.error(err);
    } finally {
      setEditLoading(false);
    }
  };

  if (loading && showMappingScreen) {
    return (
      <div className="max-w-4xl flex flex-col items-center justify-center py-16 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
        <p className="text-lg font-medium text-foreground">Mapping your preferences from our conversation</p>
        <p className="text-sm text-muted-foreground">This usually takes a few seconds. You can stay here or explore other pages.</p>
      </div>
    );
  }

  if (error && !summaries) {
    return (
      <div className="max-w-4xl space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-2">Error loading criteria</h3>
            <p className="text-muted-foreground text-center mb-4">{error}</p>
            <Button onClick={() => loadCriteria()}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const summaryMap = summaries ?? {
    lookingFor: 'Not specified yet',
    whereAndHow: 'Not specified yet',
    optimizingFor: 'Not specified yet',
    avoid: 'Not specified yet',
  };

  return (
    <div className="max-w-4xl space-y-6">
      <p className="text-muted-foreground text-sm">
        Our understanding of your job search from our conversation. Edit with the controls below or use Edit to change anything in your own words.
      </p>

      {/* Story sections */}
      {STORY_SECTIONS.map(({ key, title, icon: Icon, nudge }) => {
        const isEmpty = !summaryMap[key] || String(summaryMap[key]).trim() === FALLBACK;
        return (
          <Card key={key}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">{title}</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                aria-label={`Edit ${title}`}
                onClick={() => openEdit(key)}
              >
                <Pencil className="h-4 w-4 mr-1" />
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground whitespace-pre-wrap">{summaryMap[key]}</p>
              {isEmpty && (
                <p className="text-sm text-muted-foreground mt-2 italic">{nudge}</p>
              )}
            </CardContent>
          </Card>
        );
      })}

      {/* Edit-by-chat dialog */}
      <Dialog open={!!editingSection} onOpenChange={(open) => !open && closeEdit()}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>
              {editingSection && STORY_SECTIONS.find((s) => s.key === editingSection)?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">What do you want to change? I’ll update it for you.</p>
            {editMessages.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto rounded border p-3 bg-muted/30">
                {editMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`text-sm ${msg.role === 'user' ? 'text-right' : 'text-left'}`}
                  >
                    <span className="font-medium">{msg.role === 'user' ? 'You' : 'parablr'}: </span>
                    <span className="whitespace-pre-wrap">{msg.content}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <Textarea
                placeholder="e.g. Add Product Manager to my target roles"
                value={editInput}
                onChange={(e) => setEditInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendEditMessage();
                  }
                }}
                rows={2}
                className="resize-none"
                disabled={editLoading}
              />
              <Button
                type="button"
                size="icon"
                onClick={sendEditMessage}
                disabled={!editInput.trim() || editLoading}
                className="shrink-0"
              >
                {editLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Send className="h-4 w-4" aria-hidden />
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Rerun scan after criteria update */}
      <Dialog open={showRerunDialog} onOpenChange={setShowRerunDialog}>
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle>Rerun scan?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Criteria updated. Rerun the pipeline with your new criteria using existing jobs (no ATS sync)?
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setShowRerunDialog(false)}>
              No
            </Button>
            <Button
              onClick={() => {
                setShowRerunDialog(false);
                router.push('/jobs?rerun=1');
              }}
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Yes, rerun
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Minimal controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick add</CardTitle>
          <p className="text-sm text-muted-foreground">Add a role, location, or work mode. Changes save and refresh your summaries above.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2 items-center">
            <label className="text-sm font-medium sr-only">Add role</label>
            <Input
              placeholder="Add role title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addItem('targetTitles', newTitle)}
              className="max-w-[200px]"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => addItem('targetTitles', newTitle)}
              disabled={saving}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add role
            </Button>
            {(criteria.targetTitles ?? []).map((title, i) => (
              <Badge key={i} variant="secondary" className="gap-1">
                {title}
                <button type="button" onClick={() => removeItem('targetTitles', i)} aria-label={`Remove ${title}`}>
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <label className="text-sm font-medium sr-only">Add location</label>
            <Input
              placeholder="Add location..."
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addItem('locations', newLocation)}
              className="max-w-[200px]"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => addItem('locations', newLocation)}
              disabled={saving}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add location
            </Button>
            {(criteria.locations ?? []).map((loc, i) => (
              <Badge key={i} variant="secondary" className="gap-1">
                {loc}
                <button type="button" onClick={() => removeItem('locations', i)} aria-label={`Remove ${loc}`}>
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>

          <div>
            <span className="text-sm font-medium mr-2">Work mode:</span>
            <div className="flex flex-wrap gap-2 mt-1">
              {WORK_MODE_OPTIONS.map((opt) => {
                const active = (criteria.workModes ?? []).includes(opt.value);
                return (
                  <Badge
                    key={opt.value}
                    variant={active ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleWorkMode(opt.value)}
                  >
                    {active && '✓ '}
                    {opt.label}
                  </Badge>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
