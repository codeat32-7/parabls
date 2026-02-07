// ============================================
// parablr - Workable account identifiers to scan
// ============================================
// clientName = slug from apply.workable.com/... or jobs.workable.com; add real accounts here or via env.

export const WORKABLE_ACCOUNT_NAMES: string[] = [
  // Add Workable account client names, e.g. from job URLs
  'workable', // example
];

export function getWorkableAccountNames(): string[] {
  const fromEnv = process.env.WORKABLE_ACCOUNT_NAMES;
  if (fromEnv && typeof fromEnv === 'string') {
    return fromEnv.split(',').map((t) => t.trim()).filter(Boolean);
  }
  return WORKABLE_ACCOUNT_NAMES;
}
