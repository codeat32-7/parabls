// ============================================
// parablr - Workable public job API client
// ============================================
// Public widget API: GET https://apply.workable.com/api/v1/widget/accounts/{clientname}
// No auth required. Returns jobs for that account.

const WORKABLE_WIDGET_BASE = 'https://apply.workable.com/api/v1/widget/accounts';

export interface WorkableJob {
  id?: string;
  slug?: string;
  title?: string;
  name?: string;
  full_title?: string;
  description?: string;
  url?: string;
  application_url?: string;
  location?: string;
  country?: string;
  department?: string;
  published_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

/** Response may be { jobs: [...] } or array or similar; we normalize to array. */
export async function fetchJobs(clientName: string): Promise<WorkableJob[]> {
  const url = `${WORKABLE_WIDGET_BASE}/${encodeURIComponent(clientName)}`;
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) {
    throw new Error(`Workable fetch failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as unknown;
  if (Array.isArray(data)) return data as WorkableJob[];
  if (data && typeof data === 'object' && 'jobs' in data && Array.isArray((data as { jobs: unknown }).jobs)) {
    return (data as { jobs: WorkableJob[] }).jobs;
  }
  if (data && typeof data === 'object' && 'results' in data && Array.isArray((data as { results: unknown }).results)) {
    return (data as { results: WorkableJob[] }).results;
  }
  return [];
}
