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

    // If no criteria or criteria empty but profile has onboarding data, sync from profile (e.g. existing users)
    const criteriaEmpty = !criteria || !(criteria.targetTitles?.length);
    const profileHasData = profile?.targetRoles?.length;
    if (profile && (criteriaEmpty && profileHasData)) {
      await updateScanCriteria(buildScanCriteriaFromProfile(profile));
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
