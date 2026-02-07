import { describe, it, expect } from 'vitest';
import { generateCriteriaSummaries } from './summaries';

describe('generateCriteriaSummaries', () => {
  it('returns fallback summaries when criteria and profile are null', async () => {
    const result = await generateCriteriaSummaries(null, null);
    expect(result).toEqual({
      lookingFor: 'Not specified yet',
      whereAndHow: 'Not specified yet',
      optimizingFor: 'Not specified yet',
      avoid: 'Not specified yet',
    });
  });

  it('returns fallback when criteria and profile have no relevant data', async () => {
    const emptyCriteria = {
      id: 'c1',
      userId: 'u1',
      targetTitles: [],
      includeKeywords: [],
      excludeKeywords: [],
      roleLevels: [],
      timeWindowDays: 30,
      locations: [],
      workModes: [],
      industries: [],
      domains: [],
      compensationMin: null,
      compensationMax: null,
      updatedAt: new Date(),
    };
    const emptyProfile = {
      id: 'u1',
      email: '',
      fullName: '',
      currentCompany: null,
      currentRole: null,
      yearsExperience: null,
      skills: [],
      dailyWork: null,
      reasonForChange: null,
      targetRoles: [],
      locationPrefs: { locations: [], willingToRelocate: false, remotePreferred: false },
      industryPrefs: [],
      workModePrefs: [],
      riskAppetite: null,
      onboardingComplete: false,
      passwordSetByUser: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const result = await generateCriteriaSummaries(emptyCriteria, emptyProfile);
    expect(result.lookingFor).toBe('Not specified yet');
    expect(result.whereAndHow).toBe('Not specified yet');
    expect(result.optimizingFor).toBe('Not specified yet');
    expect(result.avoid).toBe('Not specified yet');
  });
});
