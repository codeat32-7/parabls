// ============================================
// parablr - Sync jobs from Greenhouse boards
// ============================================
// For each configured board: fetch board name, upsert company, fetch jobs, upsert jobs.
// Companies are created/updated from Greenhouse; jobs are upserted by (company_id, external_id).

import type { Job } from '@/types';
import { fetchBoard, fetchJobs, type GreenhouseJob } from './client';
import { getGreenhouseBoardTokens } from './boards';
import { getCompaniesByAtsType, upsertCompanyByAts, upsertJobs } from '@/lib/db/supabase';

const SOURCE = 'Greenhouse';

function mapGreenhouseJobToJob(gh: GreenhouseJob, companyId: string): Omit<Job, 'id' | 'scrapedAt'> {
  const locationName = gh.location?.name ?? null;
  const departmentName = gh.departments?.[0]?.name ?? null;
  let postedAt: Date | null = null;
  try {
    if (gh.updated_at) postedAt = new Date(gh.updated_at);
  } catch {
    // ignore
  }

  return {
    companyId,
    externalId: String(gh.id),
    title: gh.title,
    description: gh.content ?? null,
    location: locationName,
    workMode: null,
    department: departmentName,
    seniorityLevel: null,
    requiredSkills: [],
    niceToHaveSkills: [],
    responsibilities: [],
    salaryRange: null,
    externalUrl: gh.absolute_url,
    source: SOURCE,
    postedAt,
  };
}

export interface SyncGreenhouseResult {
  boardsProcessed: number;
  companiesCreatedOrUpdated: number;
  jobsUpserted: number;
  errors: { boardToken: string; error: string }[];
}

/**
 * Get Greenhouse board tokens to scan: from DB (seeded companies) if any, else from boards.ts / env.
 */
async function getGreenhouseTokensToScan(): Promise<string[]> {
  const fromDb = await getCompaniesByAtsType('greenhouse');
  if (fromDb.length > 0) {
    return fromDb.map((c) => c.atsIdentifier);
  }
  return getGreenhouseBoardTokens();
}

/**
 * Sync jobs from all configured Greenhouse boards.
 * Uses seeded companies in DB first; falls back to boards.ts / GREENHOUSE_BOARD_TOKENS env.
 * Creates/updates companies and upserts jobs. Safe to run repeatedly.
 */
export async function syncGreenhouseJobs(): Promise<SyncGreenhouseResult> {
  const tokens = await getGreenhouseTokensToScan();
  const result: SyncGreenhouseResult = {
    boardsProcessed: 0,
    companiesCreatedOrUpdated: 0,
    jobsUpserted: 0,
    errors: [],
  };

  for (const boardToken of tokens) {
    try {
      const board = await fetchBoard(boardToken);
      const companyName = board?.name ?? boardToken;
      const company = await upsertCompanyByAts('greenhouse', boardToken, {
        name: companyName,
        careerPageUrl: `https://boards.greenhouse.io/${boardToken}`,
      });
      result.companiesCreatedOrUpdated += 1;

      const { jobs } = await fetchJobs(boardToken, { content: true });
      if (jobs.length === 0) {
        result.boardsProcessed += 1;
        continue;
      }

      const ourJobs: Omit<Job, 'id' | 'scrapedAt'>[] = jobs.map((gh) =>
        mapGreenhouseJobToJob(gh, company.id)
      );
      await upsertJobs(ourJobs);
      result.jobsUpserted += ourJobs.length;
      result.boardsProcessed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      result.errors.push({ boardToken, error: message });
    }
  }

  return result;
}
