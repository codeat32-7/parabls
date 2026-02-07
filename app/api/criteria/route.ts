// ============================================
// parablr - Scan Criteria API Endpoint
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getScanCriteria, updateScanCriteria, getProfile, buildScanCriteriaFromProfile } from '@/lib/db/supabase';
import { generateCriteriaSummaries } from '@/lib/ai/summaries';
import { ScanCriteria } from '@/types';

export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    let criteria = await getScanCriteria(user.id);
    const profile = await getProfile(user.id);

    // Always top-up criteria from profile when profile has data and criteria is missing it (existing + new accounts)
    if (profile) {
      const fromProfile = buildScanCriteriaFromProfile(profile);
      const noCriteria = !criteria;
      const needsMerge =
        noCriteria ||
        !(criteria?.targetTitles?.length) ||
        !(criteria?.includeKeywords?.length) ||
        !(criteria?.workModes?.length) ||
        !(criteria?.locations?.length) ||
        !(criteria?.industries?.length);
      const profileHasAny = (fromProfile.targetTitles?.length || fromProfile.includeKeywords?.length || fromProfile.workModes?.length || fromProfile.locations?.length || fromProfile.industries?.length);
      if (profileHasAny && needsMerge) {
        const updates = noCriteria
          ? fromProfile
          : {
              targetTitles: (criteria!.targetTitles?.length ? criteria!.targetTitles : fromProfile.targetTitles) ?? [],
              includeKeywords: (criteria!.includeKeywords?.length ? criteria!.includeKeywords : fromProfile.includeKeywords) ?? [],
              workModes: (criteria!.workModes?.length ? criteria!.workModes : fromProfile.workModes) ?? [],
              locations: (criteria!.locations?.length ? criteria!.locations : fromProfile.locations) ?? [],
              industries: (criteria!.industries?.length ? criteria!.industries : fromProfile.industries) ?? [],
            };
        await updateScanCriteria(updates);
        criteria = await getScanCriteria(user.id);
      }
    }

    if (!criteria) {
      const summaries = await generateCriteriaSummaries(null, profile ?? null);
      const hasTargetTitles = (profile?.targetRoles?.length ?? 0) > 0;
      const hasDailyWork = !!(profile?.dailyWork && String(profile.dailyWork).trim());
      const hasYears = typeof profile?.yearsExperience === 'number';
      const criteriaComplete = hasTargetTitles && hasDailyWork && hasYears;
      const targetTitles = profile?.targetRoles ?? [];
      const profileSlice = { dailyWork: profile?.dailyWork ?? '', yearsExperience: profile?.yearsExperience ?? null, targetTitles };
      return NextResponse.json({ success: true, data: null, summaries, criteriaComplete, profileSlice });
    }

    const summaries = await generateCriteriaSummaries(criteria, profile ?? null);
    const hasTargetTitles = (criteria.targetTitles?.length ?? 0) > 0;
    const hasDailyWork = !!(profile?.dailyWork && String(profile.dailyWork).trim());
    const hasYears = typeof profile?.yearsExperience === 'number';
    const criteriaComplete = hasTargetTitles && hasDailyWork && hasYears;
    const targetTitles = criteria.targetTitles ?? profile?.targetRoles ?? [];
    const profileSlice = { dailyWork: profile?.dailyWork ?? '', yearsExperience: profile?.yearsExperience ?? null, targetTitles };
    return NextResponse.json({ success: true, data: criteria, summaries, criteriaComplete, profileSlice });
  } catch (error) {
    console.error('Error fetching criteria:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch criteria' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const updates = body as Partial<ScanCriteria>;

    const updatedCriteria = await updateScanCriteria(updates);

    return NextResponse.json({ success: true, data: updatedCriteria });
  } catch (error) {
    console.error('Error updating criteria:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update criteria' },
      { status: 500 }
    );
  }
}
