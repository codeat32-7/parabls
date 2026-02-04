'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Briefcase, 
  MapPin, 
  Building2, 
  Calendar,
  Plus,
  X,
  Save,
  Sparkles
} from 'lucide-react';
import { WORK_MODE_OPTIONS, ROLE_LEVEL_OPTIONS, TIME_WINDOW_OPTIONS } from '@/lib/constants';
import { SECTORS } from '@/types';

export default function CriteriaPage() {
  const [criteria, setCriteria] = useState({
    targetTitles: ['Senior Software Engineer', 'Staff Engineer'],
    includeKeywords: ['Python', 'TypeScript', 'React'],
    excludeKeywords: ['PHP', 'WordPress'],
    roleLevels: ['ic', 'lead'],
    timeWindowDays: 30,
    locations: ['Remote', 'Bangalore', 'Chennai'],
    workModes: ['remote', 'hybrid'],
    industries: ['Fintech', 'SaaS', 'DevTools'],
  });

  const [newTitle, setNewTitle] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newLocation, setNewLocation] = useState('');

  const addItem = (field: keyof typeof criteria, value: string) => {
    if (value.trim() && Array.isArray(criteria[field])) {
      setCriteria({
        ...criteria,
        [field]: [...(criteria[field] as string[]), value.trim()],
      });
    }
  };

  const removeItem = (field: keyof typeof criteria, index: number) => {
    if (Array.isArray(criteria[field])) {
      setCriteria({
        ...criteria,
        [field]: (criteria[field] as string[]).filter((_, i) => i !== index),
      });
    }
  };

  const toggleArrayItem = (field: keyof typeof criteria, value: string) => {
    const arr = criteria[field];
    if (!Array.isArray(arr)) return;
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

  return (
    <div className="max-w-4xl space-y-6">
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
              {criteria.targetTitles.map((title, index) => (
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
              {criteria.includeKeywords.map((keyword, index) => (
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
            <div className="flex flex-wrap gap-2">
              {criteria.excludeKeywords.map((keyword, index) => (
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

          {/* Role Level */}
          <div>
            <label className="text-sm font-medium mb-2 block">Role Level</label>
            <div className="flex flex-wrap gap-2">
              {ROLE_LEVEL_OPTIONS.map((option) => (
                <Badge
                  key={option.value}
                  variant={criteria.roleLevels.includes(option.value) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleArrayItem('roleLevels', option.value)}
                >
                  {criteria.roleLevels.includes(option.value) && '✓ '}
                  {option.label}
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
              {criteria.locations.map((location, index) => (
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
              {WORK_MODE_OPTIONS.map((option) => (
                <Badge
                  key={option.value}
                  variant={criteria.workModes.includes(option.value) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleArrayItem('workModes', option.value)}
                >
                  {criteria.workModes.includes(option.value) && '✓ '}
                  {option.label}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Industry & Domain */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <CardTitle>Industry & Domain</CardTitle>
          </div>
          <CardDescription>What sectors interest you?</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {SECTORS.slice(0, 12).map((sector) => (
              <Badge
                key={sector}
                variant={criteria.industries.includes(sector) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => toggleArrayItem('industries', sector)}
              >
                {criteria.industries.includes(sector) && '✓ '}
                {sector}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end gap-3">
        <Button variant="outline">
          <Sparkles className="mr-2 h-4 w-4" />
          AI Suggestions
        </Button>
        <Button>
          <Save className="mr-2 h-4 w-4" />
          Save Criteria
        </Button>
      </div>
    </div>
  );
}
