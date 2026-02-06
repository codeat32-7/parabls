// ============================================
// ScoutOne - Scan Criteria API Endpoint
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getScanCriteria, updateScanCriteria, getProfile, buildScanCriteriaFromProfile } from '@/lib/db/supabase';
import { ScanCriteria } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    let criteria = await getScanCriteria(user.id);
    const profile = await getProfile(user.id);

    // Sync from profile so existing accounts see conversation data (not only new signups)
    const profileHasData = profile?.targetRoles?.length;
    const noCriteria = !criteria;
    const criteriaEmpty = !criteria?.targetTitles?.length;
    // Old seed had empty include_keywords; if profile has skills, treat as stale and overwrite from profile
    const looksLikeOldSeed =
      criteria &&
      !(criteria.includeKeywords?.length) &&
      (profile?.skills?.length || profile?.targetRoles?.length);
    if (profile && profileHasData && (noCriteria || criteriaEmpty || looksLikeOldSeed)) {
      const fromProfile = buildScanCriteriaFromProfile(profile);
      // Merge: for existing criteria with old seed, overwrite with profile; otherwise only set missing fields
      const updates =
        noCriteria || criteriaEmpty || looksLikeOldSeed
          ? fromProfile
          : {
              targetTitles: criteria!.targetTitles?.length ? criteria!.targetTitles : fromProfile.targetTitles,
              includeKeywords: criteria!.includeKeywords?.length ? criteria!.includeKeywords : fromProfile.includeKeywords,
              workModes: criteria!.workModes?.length ? criteria!.workModes : fromProfile.workModes,
              locations: criteria!.locations?.length ? criteria!.locations : fromProfile.locations,
              industries: criteria!.industries?.length ? criteria!.industries : fromProfile.industries,
            };
      await updateScanCriteria(updates);
      criteria = await getScanCriteria(user.id);
    }

    if (!criteria) {
      return NextResponse.json({ success: true, data: null });
    }

    return NextResponse.json({ success: true, data: criteria });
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
