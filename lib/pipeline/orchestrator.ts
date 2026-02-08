/**
 * Pipeline orchestrator: cheap → medium → expensive; goal = 10 on Intelligence.
 * Persists state; supports continue() when there is unprocessed work.
 */

import {
  getProfile,
  getScanCriteria,
  getJobsBatch,
  getJobsByIds,
  getPipelineState,
  upsertPipelineState,
  resetPipelineState,
  getCompanyById,
  updateUserJob,
} from '@/lib/db/supabase';
import { cheapPass } from '@/lib/pipeline/cheapPass';
import { mediumPass } from '@/lib/pipeline/mediumPass';
import { gemini } from '@/lib/ai/gemini';
import type { Job, Company } from '@/types';

const CHEAP_BATCH_SIZE = 200;
const CHEAP_TARGET_PASSED = 400;
const MEDIUM_MAX_OUTPUT = 70;
const EXPENSIVE_BATCH_SIZE = 10;
const INTELLIGENCE_GOAL = 10;

const DEFAULT_COMPANY: Company = {
  id: '',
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
};

/**
 * Check if there is unprocessed work (should continue instead of fetch+run).
 * Uses pending job-id arrays only; after reset we have empty arrays so we do a fresh fetch+run.
 */
export async function hasUnprocessedWork(userId: string): Promise<boolean> {
  const state = await getPipelineState(userId);
  if (!state) return false;
  const hasPending =
    (state.pendingExpensiveJobIds?.length ?? 0) > 0 ||
    (state.pendingMediumJobIds?.length ?? 0) > 0 ||
    (state.pendingCheapJobIds?.length ?? 0) > 0;
  return hasPending;
}

/**
 * Start or reset pipeline and run cheap → medium → expensive until we have INTELLIGENCE_GOAL on Intelligence.
 * Call this after a fresh sync (fetch). Does not perform fetch.
 */
export async function run(userId: string): Promise<{ ok: boolean; message: string }> {
  const profile = await getProfile(userId);
  const scanCriteria = await getScanCriteria(userId);
  if (!profile) {
    return { ok: false, message: 'Profile not found. Complete onboarding first.' };
  }

  await resetPipelineState(userId);
  await upsertPipelineState(userId, { status: 'cheap' });

  const allCheapPassed: string[] = [];
  let cheapProcessed = 0;
  let offset = 0;

  for (;;) {
    const batch = await getJobsBatch(offset, CHEAP_BATCH_SIZE);
    if (batch.length === 0) break;
    cheapProcessed += batch.length;
    const passed = cheapPass(batch, profile, scanCriteria);
    allCheapPassed.push(...passed);
    await upsertPipelineState(userId, {
      cheapProcessed,
      cheapPassed: allCheapPassed.length,
      lastStage: 'cheap',
      status: 'cheap',
    });
    if (batch.length < CHEAP_BATCH_SIZE) break;
    if (allCheapPassed.length >= CHEAP_TARGET_PASSED) break;
    offset += CHEAP_BATCH_SIZE;
  }

  const mediumJobIds = allCheapPassed.slice(0, CHEAP_TARGET_PASSED);
  const mediumJobs = await getJobsByIds(mediumJobIds);
  const passedMedium = mediumPass(mediumJobs, scanCriteria, {
    threshold: 0.5,
    maxOutput: MEDIUM_MAX_OUTPUT,
  });

  await upsertPipelineState(userId, {
    mediumProcessed: mediumJobs.length,
    mediumPassed: passedMedium.length,
    lastStage: 'medium',
    status: 'expensive',
    pendingExpensiveJobIds: passedMedium,
    lastMediumPassedJobIds: passedMedium,
  });

  const result = await runExpensiveBatches(userId, profile, passedMedium);
  return result;
}

/**
 * Continue pipeline from current state (drain expensive queue, then medium, then cheap).
 * Call when hasUnprocessedWork() is true instead of syncing.
 */
export async function continuePipeline(userId: string): Promise<{ ok: boolean; message: string }> {
  const state = await getPipelineState(userId);
  if (!state) {
    return run(userId);
  }
  const profile = await getProfile(userId);
  const scanCriteria = await getScanCriteria(userId);
  if (!profile) {
    return { ok: false, message: 'Profile not found.' };
  }

  const pendingExpensive = state.pendingExpensiveJobIds ?? [];
  if (pendingExpensive.length > 0) {
    const result = await runExpensiveBatches(userId, profile, pendingExpensive);
    if (result.ok) return result;
  }

  const pendingMedium = state.pendingMediumJobIds ?? [];
  if (pendingMedium.length > 0) {
    const jobs = await getJobsByIds(pendingMedium);
    const passed = mediumPass(jobs, scanCriteria, { threshold: 0.5, maxOutput: MEDIUM_MAX_OUTPUT });
    await upsertPipelineState(userId, {
      status: 'expensive',
      pendingExpensiveJobIds: passed,
      pendingMediumJobIds: [],
    });
    return runExpensiveBatches(userId, profile, passed);
  }

  await upsertPipelineState(userId, { status: 'idle' });
  return { ok: true, message: 'Pipeline finished.' };
}

async function runExpensiveBatches(
  userId: string,
  profile: Awaited<ReturnType<typeof getProfile>>,
  jobIds: string[]
): Promise<{ ok: boolean; message: string }> {
  if (!profile) return { ok: false, message: 'No profile' };
  const state = await getPipelineState(userId);
  let expensiveProcessed = state?.expensiveProcessed ?? 0;
  let intelligencePushed = state?.intelligencePushed ?? 0;
  let remaining = [...jobIds];

  while (remaining.length > 0 && intelligencePushed < INTELLIGENCE_GOAL) {
    const batchIds = remaining.slice(0, EXPENSIVE_BATCH_SIZE);
    remaining = remaining.slice(EXPENSIVE_BATCH_SIZE);
    const jobs = await getJobsByIds(batchIds);

    for (const job of jobs) {
      try {
        let company = await getCompanyById(job.companyId);
        if (!company) company = { ...DEFAULT_COMPANY, id: job.companyId };
        const result = await gemini.analyzeFit(profile, job, company);
        await updateUserJob(job.id, {
          fitScore: result.fitScore,
          fitReasoning: result.reasoning,
          skillMatch: result.skillMatch,
        });
        expensiveProcessed += 1;
        if (result.fitScore === 'strong_fit' || result.fitScore === 'good_fit') {
          intelligencePushed += 1;
        }
      } catch (err) {
        console.error('Expensive pass error for job', job.id, err);
      }
    }

    await upsertPipelineState(userId, {
      expensiveProcessed,
      intelligencePushed,
      lastStage: 'expensive',
      status: remaining.length > 0 ? 'expensive' : 'idle',
      pendingExpensiveJobIds: remaining,
    });

    if (intelligencePushed >= INTELLIGENCE_GOAL) {
      return { ok: true, message: `Pipeline pushed ${intelligencePushed} jobs to Intelligence.` };
    }
  }

  if (remaining.length === 0) {
    await upsertPipelineState(userId, { status: 'idle', pendingExpensiveJobIds: [] });
  }
  return { ok: true, message: `Classified batch. ${intelligencePushed} on Intelligence so far.` };
}
