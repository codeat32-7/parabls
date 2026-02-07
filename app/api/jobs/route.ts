// ============================================
// parablr - Jobs API Endpoint
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getJobs, getUserJobs } from '@/lib/db/supabase';
import { syncGreenhouseJobs } from '@/lib/greenhouse/sync';
import { syncWorkableJobs } from '@/lib/workable/sync';

export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Get all jobs
    const jobs = await getJobs();

    // Get user's job interactions (shortlisted, rejected, etc.)
    const userJobs = await getUserJobs(user.id);

    // Merge user job data with jobs
    const jobsWithUserData = jobs.map((job) => {
      const userJob = userJobs.find((uj) => uj.jobId === job.id);
      return {
        ...job,
        status: userJob?.status || null,
        fitScore: userJob?.fitScore || null,
        fitReasoning: userJob?.fitReasoning || null,
        skillMatch: userJob?.skillMatch || null,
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

/** POST: run job sync from Greenhouse + Workable (fetch, upsert companies + jobs). Requires auth. */
export async function POST(_request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const [greenhouse, workable] = await Promise.all([
      syncGreenhouseJobs(),
      syncWorkableJobs(),
    ]);

    const totalJobs = greenhouse.jobsUpserted + workable.jobsUpserted;
    const totalSources = greenhouse.boardsProcessed + workable.accountsProcessed;

    return NextResponse.json({
      success: true,
      data: {
        greenhouse,
        workable,
        totalJobs,
        totalSources,
        message: `Synced ${totalJobs} jobs from ${totalSources} sources (Greenhouse: ${greenhouse.boardsProcessed}, Workable: ${workable.accountsProcessed}).`,
      },
    });
  } catch (error) {
    console.error('Error syncing jobs:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to sync jobs' },
      { status: 500 }
    );
  }
}
