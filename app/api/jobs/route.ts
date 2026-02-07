// ============================================
// parablr - Jobs API Endpoint
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getJobs, getUserJobs } from '@/lib/db/supabase';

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
