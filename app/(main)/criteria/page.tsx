'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Briefcase, 
  MapPin, 
  Building2, 
  Calendar,
  Plus,
  X,
  Save,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { WORK_MODE_OPTIONS, TIME_WINDOW_OPTIONS } from '@/lib/constants';
import { ScanCriteria } from '@/types';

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

export default function CriteriaPage() {
  const [criteria, setCriteria] = useState<Partial<ScanCriteria>>(defaultCriteria);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newExcludeKeyword, setNewExcludeKeyword] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newRoleLevel, setNewRoleLevel] = useState('');

  useEffect(() => {
    loadCriteria();
  }, []);

  const loadCriteria = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/criteria');
      const result = await response.json();
      
      if (result.success) {
        if (result.data) {
          setCriteria({ ...defaultCriteria, ...result.data });
        } else {
          setCriteria(defaultCriteria);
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

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const response = await fetch('/api/criteria', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(criteria),
      });
      
      const result = await response.json();
      
      if (result.success) {
        setCriteria(result.data);
        // Show success message (you could add a toast here)
      } else {
        setError(result.error || 'Failed to save criteria');
      }
    } catch (err) {
      setError('Failed to save criteria');
      console.error('Error saving criteria:', err);
    } finally {
      setSaving(false);
    }
  };

  const addItem = (field: keyof ScanCriteria, value: string) => {
    if (value.trim()) {
      const current = criteria[field] as string[] || [];
      setCriteria({
        ...criteria,
        [field]: [...current, value.trim()],
      });
    }
  };

  const removeItem = (field: keyof ScanCriteria, index: number) => {
    const current = criteria[field] as string[] || [];
    setCriteria({
      ...criteria,
      [field]: current.filter((_, i) => i !== index),
    });
  };

  const toggleArrayItem = (field: keyof ScanCriteria, value: string) => {
    const arr = (criteria[field] as string[]) || [];
    if (arr.includes(value)) {
      setCriteria({
        ...criteria,
        [field]: arr.filter((v) => v !== value),
      });
    } else {
      setCriteria({
        ...criteria,
        [field]: [...arr, value],
      });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl space-y-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64 mt-2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error && !criteria.targetTitles) {
    return (
      <div className="max-w-4xl space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-2">Error loading criteria</h3>
            <p className="text-muted-foreground text-center mb-4">{error}</p>
            <Button onClick={loadCriteria}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <p className="text-muted-foreground text-sm">
        Criteria from our conversation—what we understood about your job search. Edit or add below as needed.
      </p>
      {/* Role Targets */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" />
            <CardTitle>Role Targets</CardTitle>
          </div>
          <CardDescription>What kind of roles are you looking for?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Target Titles */}
          <div>
            <label className="text-sm font-medium mb-2 block">Job Titles</label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add job title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('targetTitles', newTitle);
                    setNewTitle('');
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => {
                  addItem('targetTitles', newTitle);
                  setNewTitle('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(criteria.targetTitles || []).map((title, index) => (
                <Badge key={index} variant="secondary" className="gap-1">
                  {title}
                  <button onClick={() => removeItem('targetTitles', index)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          {/* Include Keywords */}
          <div>
            <label className="text-sm font-medium mb-2 block">Include Keywords</label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add keyword to include..."
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('includeKeywords', newKeyword);
                    setNewKeyword('');
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => {
                  addItem('includeKeywords', newKeyword);
                  setNewKeyword('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(criteria.includeKeywords || []).map((keyword, index) => (
                <Badge key={index} variant="default" className="gap-1 bg-green-100 text-green-800 hover:bg-green-200">
                  + {keyword}
                  <button onClick={() => removeItem('includeKeywords', index)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          {/* Exclude Keywords */}
          <div>
            <label className="text-sm font-medium mb-2 block">Exclude Keywords</label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add keyword to exclude..."
                value={newExcludeKeyword}
                onChange={(e) => setNewExcludeKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('excludeKeywords', newExcludeKeyword);
                    setNewExcludeKeyword('');
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => {
                  addItem('excludeKeywords', newExcludeKeyword);
                  setNewExcludeKeyword('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(criteria.excludeKeywords || []).map((keyword, index) => (
                <Badge key={index} variant="destructive" className="gap-1">
                  - {keyword}
                  <button onClick={() => removeItem('excludeKeywords', index)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          {/* Role Level — from conversation + free add */}
          <div>
            <label className="text-sm font-medium mb-2 block">Role Level</label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add role level (e.g. IC, Tech Lead, Manager)..."
                value={newRoleLevel}
                onChange={(e) => setNewRoleLevel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('roleLevels', newRoleLevel);
                    setNewRoleLevel('');
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => {
                  addItem('roleLevels', newRoleLevel);
                  setNewRoleLevel('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(criteria.roleLevels || []).map((level, index) => (
                <Badge key={index} variant="secondary" className="gap-1">
                  {level}
                  <button onClick={() => removeItem('roleLevels', index)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Time Window */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle>Time Window</CardTitle>
          </div>
          <CardDescription>How recent should job postings be?</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {TIME_WINDOW_OPTIONS.map((option) => (
              <Badge
                key={option.value}
                variant={criteria.timeWindowDays === option.value ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => setCriteria({ ...criteria, timeWindowDays: option.value })}
              >
                {criteria.timeWindowDays === option.value && '✓ '}
                {option.label}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Location & Work Mode */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <CardTitle>Location & Work Mode</CardTitle>
          </div>
          <CardDescription>Where do you want to work?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Locations */}
          <div>
            <label className="text-sm font-medium mb-2 block">Locations</label>
            <div className="flex gap-2 mb-2">
              <Input
                placeholder="Add location..."
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addItem('locations', newLocation);
                    setNewLocation('');
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => {
                  addItem('locations', newLocation);
                  setNewLocation('');
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(criteria.locations || []).map((location, index) => (
                <Badge key={index} variant="secondary" className="gap-1">
                  {location}
                  <button onClick={() => removeItem('locations', index)}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          {/* Work Mode */}
          <div>
            <label className="text-sm font-medium mb-2 block">Work Mode</label>
            <div className="flex flex-wrap gap-2">
              {WORK_MODE_OPTIONS.map((option) => {
                const workModes = criteria.workModes || [];
                return (
                  <Badge
                    key={option.value}
                    variant={workModes.includes(option.value as any) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleArrayItem('workModes', option.value)}
                  >
                    {workModes.includes(option.value as any) && '✓ '}
                    {option.label}
                  </Badge>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Industry & Domain — from conversation + free add (no fixed list) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <CardTitle>Industry & Domain</CardTitle>
          </div>
          <CardDescription>Sectors from our conversation; add or edit as you like.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 mb-2">
            <Input
              placeholder="Add sector or industry (e.g. Proptech, FM, SaaS)..."
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  addItem('industries', newIndustry);
                  setNewIndustry('');
                }
              }}
            />
            <Button
              size="icon"
              onClick={() => {
                addItem('industries', newIndustry);
                setNewIndustry('');
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(criteria.industries || []).map((industry, index) => (
              <Badge key={index} variant="secondary" className="gap-1">
                {industry}
                <button onClick={() => removeItem('industries', index)}>
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}
        <Button variant="outline" disabled={saving}>
          <Sparkles className="mr-2 h-4 w-4" />
          AI Suggestions
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? 'Saving...' : 'Save Criteria'}
        </Button>
      </div>
    </div>
  );
}
