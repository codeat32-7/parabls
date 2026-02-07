import { describe, it, expect } from 'vitest';
import { buildScanCriteriaFromProfile } from './supabase';
import type { UserProfile } from '@/types';

function mockProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'user-1',
    email: 'test@example.com',
    fullName: 'Test User',
    currentCompany: null,
    currentRole: null,
    yearsExperience: null,
    skills: [],
    dailyWork: null,
    reasonForChange: null,
    targetRoles: [],
    locationPrefs: { locations: [], willingToRelocate: false, remotePreferred: true },
    industryPrefs: [],
    workModePrefs: [],
    riskAppetite: null,
    onboardingComplete: false,
    passwordSetByUser: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('buildScanCriteriaFromProfile', () => {
  it('maps targetRoles to targetTitles', () => {
    const profile = mockProfile({ targetRoles: ['Engineer', 'Lead'] });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.targetTitles).toEqual(['Engineer', 'Lead']);
  });

  it('maps skills to includeKeywords', () => {
    const profile = mockProfile({ skills: ['TypeScript', 'React'] });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.includeKeywords).toEqual(['TypeScript', 'React']);
  });

  it('maps locationPrefs.locations to locations', () => {
    const profile = mockProfile({
      locationPrefs: { locations: ['Berlin', 'Remote'], willingToRelocate: false, remotePreferred: true },
    });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.locations).toEqual(['Berlin', 'Remote']);
  });

  it('uses workModePrefs when present', () => {
    const profile = mockProfile({ workModePrefs: ['remote', 'hybrid'] });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.workModes).toEqual(['remote', 'hybrid']);
  });

  it('defaults to remote when workModePrefs empty but remotePreferred true', () => {
    const profile = mockProfile({
      workModePrefs: [],
      locationPrefs: { locations: [], willingToRelocate: false, remotePreferred: true },
    });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.workModes).toEqual(['remote']);
  });

  it('returns empty arrays when profile has no relevant data', () => {
    const profile = mockProfile({
      locationPrefs: { locations: [], willingToRelocate: false, remotePreferred: false },
    });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.targetTitles).toEqual([]);
    expect(result.includeKeywords).toEqual([]);
    expect(result.locations).toEqual([]);
    expect(result.workModes).toEqual([]);
    expect(result.industries).toEqual([]);
  });

  it('maps industryPrefs to industries', () => {
    const profile = mockProfile({ industryPrefs: ['SaaS', 'Fintech'] });
    const result = buildScanCriteriaFromProfile(profile);
    expect(result.industries).toEqual(['SaaS', 'Fintech']);
  });
});
