// ============================================
// Pipeline state API – current run counts/status for funnel UI
// ============================================

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPipelineState } from '@/lib/db/supabase';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const state = await getPipelineState(user.id);
    if (!state) {
      return NextResponse.json({
        success: true,
        data: {
          status: 'idle',
          cheapProcessed: 0,
          cheapPassed: 0,
          mediumProcessed: 0,
          mediumPassed: 0,
          expensiveProcessed: 0,
          intelligencePushed: 0,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        runId: state.runId,
        startedAt: state.startedAt,
        lastStage: state.lastStage,
        status: state.status,
        cheapProcessed: state.cheapProcessed,
        cheapPassed: state.cheapPassed,
        mediumProcessed: state.mediumProcessed,
        mediumPassed: state.mediumPassed,
        expensiveProcessed: state.expensiveProcessed,
        intelligencePushed: state.intelligencePushed,
      },
    });
  } catch (error) {
    console.error('Error fetching pipeline state:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch pipeline state' },
      { status: 500 }
    );
  }
}
