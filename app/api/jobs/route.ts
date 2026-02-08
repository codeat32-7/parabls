// ============================================
// parablr - Jobs API Endpoint
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  getJobsBatch,
  getIntelligenceJobsBatch,
  getUserJobs,
} from '@/lib/db/supabase';
import { syncGreenhouseJobs } from '@/lib/greenhouse/sync';
import { syncWorkableJobs } from '@/lib/workable/sync';
import { hasUnprocessedWork, run, continuePipeline } from '@/lib/pipeline/orchestrator';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') ?? 'all';
    const offset = Math.max(0, parseInt(searchParams.get('offset') ?? '0', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));

    if (view === 'intelligence') {
      const data = await getIntelligenceJobsBatch(offset, limit, user.id);
      return NextResponse.json({ success: true, data });
    }

    // view=all (default): paginated all jobs with user data merged
    const jobs = await getJobsBatch(offset, limit);
    const userJobs = await getUserJobs(user.id);
    const jobsWithUserData = jobs.map((job) => {
      const userJob = userJobs.find((uj) => uj.jobId === job.id);
      return {
        ...job,
        status: userJob?.status ?? null,
        fitScore: userJob?.fitScore ?? null,
        fitReasoning: userJob?.fitReasoning ?? null,
        skillMatch: userJob?.skillMatch ?? null,
      };
    });

    return NextResponse.json({ success: true, data: jobsWithUserData });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch jobs' },
      { status: 500 }
    );
  }
}

/** POST: Scan jobs. If rerun=true, skip ATS sync and run cheap→medium→expensive on existing jobs. Else if unprocessed work, continue; else sync then run. */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    let rerun = false;
    try {
      const url = new URL(request.url);
      rerun = url.searchParams.get('rerun') === '1' || url.searchParams.get('rerun') === 'true';
      if (!rerun && request.body) {
        const body = await request.json().catch(() => ({}));
        rerun = !!body?.rerun;
      }
    } catch {
      // ignore
    }

    if (rerun) {
      const runResult = await run(user.id);
      if (!runResult.ok) {
        return NextResponse.json(
          { success: false, error: runResult.message },
          { status: 400 }
        );
      }
      return NextResponse.json({
        success: true,
        data: {
          rerun: true,
          message: 'Rerun started with current criteria; using existing jobs.',
        },
      });
    }

    const unprocessed = await hasUnprocessedWork(user.id);
    if (unprocessed) {
      const result = await continuePipeline(user.id);
      return NextResponse.json({
        success: result.ok,
        data: {
          continued: true,
          message: result.message,
        },
        ...(result.ok ? {} : { error: result.message }),
      });
    }

    const [greenhouse, workable] = await Promise.all([
      syncGreenhouseJobs(),
      syncWorkableJobs(),
    ]);
    const totalJobs = greenhouse.jobsUpserted + workable.jobsUpserted;
    const totalSources = greenhouse.boardsProcessed + workable.accountsProcessed;

    const runResult = await run(user.id);
    if (!runResult.ok) {
      return NextResponse.json(
        { success: false, error: runResult.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        greenhouse,
        workable,
        totalJobs,
        totalSources,
        continued: false,
        message: `Synced ${totalJobs} jobs; ${runResult.message}`,
      },
    });
  } catch (error) {
    console.error('Error in scan/jobs:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to scan jobs' },
      { status: 500 }
    );
  }
}
