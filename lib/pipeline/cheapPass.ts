/**
 * Cheap pass: rule-based filter (no LLM).
 * Uses profile + scan_criteria for geography and work mode.
 */

import type { Job, UserProfile, ScanCriteria } from '@/types';

function normalizeLocation(s: string | null): string {
  if (!s || typeof s !== 'string') return '';
  return s.trim().toLowerCase();
}

function jobIsRemote(job: Job): boolean {
  if (job.workMode === 'remote') return true;
  const loc = normalizeLocation(job.location);
  return loc.includes('remote') || loc === 'anywhere' || loc === 'distributed';
}

/**
 * Returns job IDs that pass the cheap rules (geography + work mode).
 */
export function cheapPass(
  jobs: Job[],
  profile: UserProfile | null,
  scanCriteria: ScanCriteria | null
): string[] {
  const locations: string[] =
    (scanCriteria?.locations?.length && scanCriteria.locations) ||
    profile?.locationPrefs?.locations ||
    [];
  const workModes = (scanCriteria?.workModes?.length && scanCriteria.workModes) ||
    profile?.workModePrefs ||
    [];
  const remotePreferred = profile?.locationPrefs?.remotePreferred ?? false;
  const normalizedUserLocs = new Set(locations.map(normalizeLocation).filter(Boolean));
  const onlyRemote = workModes.length === 1 && workModes[0] === 'remote';
  const hasLocationFilter = normalizedUserLocs.size > 0 || remotePreferred || workModes.length > 0;

  const passed: string[] = [];
  for (const job of jobs) {
    const remote = jobIsRemote(job);

    // Work mode: if user wants only remote, reject non-remote
    if (onlyRemote && !remote) continue;

    if (!hasLocationFilter) {
      passed.push(job.id);
      continue;
    }

    if (!remote) {
      const jobLoc = normalizeLocation(job.location);
      if (!jobLoc) continue;
      const matchesUser =
        normalizedUserLocs.has(jobLoc) ||
        [...normalizedUserLocs].some((ul) => jobLoc.includes(ul) || ul.includes(jobLoc));
      if (!matchesUser) continue;
    } else {
      const userAllowsRemote =
        remotePreferred ||
        workModes.includes('remote') ||
        normalizedUserLocs.has('remote') ||
        [...normalizedUserLocs].some((l) => l.includes('remote'));
      if (!userAllowsRemote) continue;
    }

    passed.push(job.id);
  }
  return passed;
}
