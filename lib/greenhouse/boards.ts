// ============================================
// parablr - Greenhouse board tokens to scan
// ============================================
// Board token = slug from job board URL, e.g. boards.greenhouse.io/ACME/jobs → "ACME"
// Add tokens here or later load from DB/env. No auth required for public boards.

// Add board tokens (slug from URL e.g. boards.greenhouse.io/ACME → "ACME").
// Override via env GREENHOUSE_BOARD_TOKENS=acme,globex
export const GREENHOUSE_BOARD_TOKENS: string[] = [
  'vaulttec', // example from Greenhouse docs; add real tokens or set env
];

/**
 * Optional: board tokens from env (comma-separated) override or extend the list.
 * e.g. GREENHOUSE_BOARD_TOKENS=acme,globex
 */
export function getGreenhouseBoardTokens(): string[] {
  const fromEnv = process.env.GREENHOUSE_BOARD_TOKENS;
  if (fromEnv && typeof fromEnv === 'string') {
    return fromEnv.split(',').map((t) => t.trim()).filter(Boolean);
  }
  return GREENHOUSE_BOARD_TOKENS;
}
