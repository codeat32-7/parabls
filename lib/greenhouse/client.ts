// ============================================
// parablr - Greenhouse Job Board API client
// ============================================
// Public API: https://developers.greenhouse.io/job-board.html
// No auth required for GET. Base: https://boards-api.greenhouse.io/v1

const GREENHOUSE_BOARDS_BASE = 'https://boards-api.greenhouse.io/v1';

export interface GreenhouseBoard {
  name: string;
  content?: string;
}

export interface GreenhouseJobLocation {
  name: string;
}

export interface GreenhouseJob {
  id: number;
  internal_job_id?: number | null;
  title: string;
  updated_at: string;
  requisition_id?: string | null;
  location: GreenhouseJobLocation | null;
  absolute_url: string;
  language?: string;
  content?: string;
  departments?: { id: number; name: string }[];
  metadata?: unknown;
}

export interface GreenhouseJobsResponse {
  jobs: GreenhouseJob[];
  meta: { total: number };
}

/**
 * Fetch board metadata (company name and optional content).
 * GET /v1/boards/{board_token}
 */
export async function fetchBoard(boardToken: string): Promise<GreenhouseBoard | null> {
  const url = `${GREENHOUSE_BOARDS_BASE}/boards/${encodeURIComponent(boardToken)}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) return null;
  const data = (await res.json()) as GreenhouseBoard;
  return data;
}

/**
 * Fetch all jobs for a board. Use ?content=true for full descriptions.
 * GET /v1/boards/{board_token}/jobs
 */
export async function fetchJobs(
  boardToken: string,
  options?: { content?: boolean }
): Promise<GreenhouseJobsResponse> {
  const content = options?.content === true ? 'true' : 'false';
  const url = `${GREENHOUSE_BOARDS_BASE}/boards/${encodeURIComponent(boardToken)}/jobs?content=${content}`;
  const res = await fetch(url, { next: { revalidate: 60 } });
  if (!res.ok) {
    throw new Error(`Greenhouse jobs fetch failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as GreenhouseJobsResponse;
}
