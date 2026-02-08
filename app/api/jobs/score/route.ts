// ============================================
// parablr - Score/classify jobs against user profile (AI fit analysis)
// ============================================

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  getProfile,
  getJobs,
  getUserJobs,
  getCompanyById,
  updateUserJob,
} from '@/lib/db/supabase';
import { gemini } from '@/lib/ai/gemini';
import type { Company } from '@/types';

const MAX_JOBS_PER_REQUEST = 15;

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await getProfile(user.id);
    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'Profile not found. Complete onboarding first.' },
        { status: 400 }
      );
    }

    const [jobs, userJobs] = await Promise.all([getJobs(), getUserJobs(user.id)]);
    const jobIdsWithScore = new Set(
      userJobs.filter((uj) => uj.fitScore != null).map((uj) => uj.jobId)
    );
    const toScore = jobs.filter((j) => !jobIdsWithScore.has(j.id)).slice(0, MAX_JOBS_PER_REQUEST);

    if (toScore.length === 0) {
      return NextResponse.json({
        success: true,
        data: { scored: 0, message: 'All jobs are already classified.' },
      });
    }

    let scored = 0;
    const errors: string[] = [];

    for (const job of toScore) {
      try {
        let company: Company | null = await getCompanyById(job.companyId);
        if (!company) {
          company = {
            id: job.companyId,
            name: 'Unknown',
            slug: '',
            description: null,
            sectors: [],
            hqLocation: null,
            stage: null,
            employeeRange: null,
            atsType: 'custom',
            atsIdentifier: null,
            careerPageUrl: null,
            logoUrl: null,
            linkedinUrl: null,
            glassdoorUrl: null,
            addedBy: 'auto',
            lastScannedAt: null,
            jobCount: 0,
            createdAt: new Date(),
          } as Company;
        }

        const result = await gemini.analyzeFit(profile, job, company);
        await updateUserJob(job.id, {
          fitScore: result.fitScore,
          fitReasoning: result.reasoning,
          skillMatch: result.skillMatch,
        });
        scored += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${job.title}: ${msg}`);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        scored,
        total: toScore.length,
        errors: errors.length > 0 ? errors : undefined,
        message:
          errors.length === 0
            ? `Classified ${scored} job${scored === 1 ? '' : 's'}.`
            : `Classified ${scored} of ${toScore.length} jobs. ${errors.length} failed.`,
      },
    });
  } catch (error) {
    console.error('Error scoring jobs:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to classify jobs.',
      },
      { status: 500 }
    );
  }
}
