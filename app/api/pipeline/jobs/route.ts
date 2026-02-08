// ============================================
// Pipeline jobs by stage – on-demand list (e.g. medium-passed)
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPipelineState, getJobsByIds } from '@/lib/db/supabase';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const stage = searchParams.get('stage');

    if (stage !== 'medium') {
      return NextResponse.json(
        { success: false, error: 'Supported stage is "medium"' },
        { status: 400 }
      );
    }

    const state = await getPipelineState(user.id);
    const ids = state?.lastMediumPassedJobIds ?? [];
    if (ids.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    const jobs = await getJobsByIds(ids);
    // Preserve order of ids (medium pass score order)
    const byId = new Map(jobs.map((j) => [j.id, j]));
    const ordered = ids.map((id) => byId.get(id)).filter(Boolean);

    return NextResponse.json({ success: true, data: ordered });
  } catch (error) {
    console.error('Error fetching pipeline jobs:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch pipeline jobs' },
      { status: 500 }
    );
  }
}
