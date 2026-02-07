// ============================================
// parablr - Sync jobs from Workable accounts
// ============================================

import type { Job } from '@/types';
import { fetchJobs, type WorkableJob } from './client';
import { getWorkableAccountNames } from './boards';
import { upsertCompanyByAts, upsertJobs } from '@/lib/db/supabase';

const SOURCE = 'Workable';

function mapWorkableJobToJob(wj: WorkableJob, companyId: string, accountName: string): Omit<Job, 'id' | 'scrapedAt'> {
  const id = wj.id ?? wj.slug ?? String(Math.random().toString(36).slice(2));
  const title = wj.title ?? wj.name ?? wj.full_title ?? 'Job';
  const description = typeof wj.description === 'string' ? wj.description : null;
  const location = typeof wj.location === 'string' ? wj.location : (wj.country as string) ?? null;
  const externalUrl = wj.application_url ?? wj.url ?? `https://apply.workable.com/${accountName}`;
  let postedAt: Date | null = null;
  const dateStr = wj.published_at ?? wj.updated_at;
  if (dateStr && typeof dateStr === 'string') {
    try {
      postedAt = new Date(dateStr);
    } catch {
      // ignore
    }
  }

  return {
    companyId,
    externalId: id,
    title,
    description,
    location,
    workMode: null,
    department: typeof wj.department === 'string' ? wj.department : null,
    seniorityLevel: null,
    requiredSkills: [],
    niceToHaveSkills: [],
    responsibilities: [],
    salaryRange: null,
    externalUrl,
    source: SOURCE,
    postedAt,
  };
}

export interface SyncWorkableResult {
  accountsProcessed: number;
  companiesCreatedOrUpdated: number;
  jobsUpserted: number;
  errors: { accountName: string; error: string }[];
}

export async function syncWorkableJobs(): Promise<SyncWorkableResult> {
  const names = getWorkableAccountNames();
  const result: SyncWorkableResult = {
    accountsProcessed: 0,
    companiesCreatedOrUpdated: 0,
    jobsUpserted: 0,
    errors: [],
  };

  for (const clientName of names) {
    try {
      const companyDisplayName = clientName.charAt(0).toUpperCase() + clientName.slice(1).replace(/-/g, ' ');
      const company = await upsertCompanyByAts('workable', clientName, {
        name: companyDisplayName,
        careerPageUrl: `https://apply.workable.com/${clientName}`,
      });
      result.companiesCreatedOrUpdated += 1;

      const jobs = await fetchJobs(clientName);
      if (jobs.length === 0) {
        result.accountsProcessed += 1;
        continue;
      }

      const ourJobs: Omit<Job, 'id' | 'scrapedAt'>[] = jobs.map((wj) =>
        mapWorkableJobToJob(wj, company.id, clientName)
      );
      await upsertJobs(ourJobs);
      result.jobsUpserted += ourJobs.length;
      result.accountsProcessed += 1;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      result.errors.push({ accountName: clientName, error: message });
    }
  }

  return result;
}
