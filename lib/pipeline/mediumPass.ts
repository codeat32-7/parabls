/**
 * Medium pass: keyword/title similarity (no embeddings for MVP).
 * Scores jobs by overlap with targetTitles and includeKeywords; applies threshold.
 */

import type { Job, ScanCriteria } from '@/types';

function tokenize(s: string | null): string[] {
  if (!s || typeof s !== 'string') return [];
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function scoreJob(
  job: Job,
  targetTitles: string[],
  includeKeywords: string[],
  excludeKeywords: string[]
): number {
  const jobText = [job.title, job.department].filter(Boolean).join(' ');
  const jobTokens = new Set(tokenize(jobText));
  if (jobTokens.size === 0) return 0;

  const targets = new Set<string>();
  targetTitles.forEach((t) => tokenize(t).forEach((w) => targets.add(w)));
  includeKeywords.forEach((k) => tokenize(k).forEach((w) => targets.add(w)));
  const exclude = new Set<string>();
  excludeKeywords.forEach((k) => tokenize(k).forEach((w) => exclude.add(w)));

  for (const ex of exclude) {
    if (jobTokens.has(ex)) return 0;
  }

  if (targets.size === 0) return 1;
  let matches = 0;
  for (const t of targets) {
    if (jobTokens.has(t)) matches++;
  }
  return matches / targets.size;
}

export interface MediumPassOptions {
  threshold?: number;
  maxOutput?: number;
}

/**
 * Returns job IDs that pass the medium pass (title/keyword similarity above threshold).
 * Optionally capped at maxOutput (top by score).
 */
export function mediumPass(
  jobs: Job[],
  scanCriteria: ScanCriteria | null,
  options: MediumPassOptions = {}
): string[] {
  const { threshold = 0.5, maxOutput = 100 } = options;
  const targetTitles = scanCriteria?.targetTitles ?? [];
  const includeKeywords = scanCriteria?.includeKeywords ?? [];
  const excludeKeywords = scanCriteria?.excludeKeywords ?? [];
  const hasCriteria =
    targetTitles.length > 0 || includeKeywords.length > 0 || excludeKeywords.length > 0;

  if (!hasCriteria) {
    return jobs.slice(0, maxOutput).map((j) => j.id);
  }

  const scored = jobs.map((job) => ({
    id: job.id,
    score: scoreJob(job, targetTitles, includeKeywords, excludeKeywords),
  }));
  let passed = scored
    .filter((s) => s.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxOutput)
    .map((s) => s.id);
  // Fallback: if none pass the threshold, send top N by score (score > 0) so Gemini can still run
  if (passed.length === 0) {
    passed = scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxOutput)
      .map((s) => s.id);
  }
  return passed;
}
