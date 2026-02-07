// ============================================
// parablr - Criteria Summary Generator (guardrailed LLM)
// ============================================
// Turns structured criteria + profile into four short narrative strings.
// No hallucination: only provided data may be used; fallbacks when empty.

import { gemini } from '@/lib/ai/gemini';
import type { ScanCriteria, UserProfile } from '@/types';

const FALLBACK = 'Not specified yet';

export interface CriteriaSummaries {
  lookingFor: string;
  whereAndHow: string;
  optimizingFor: string;
  avoid: string;
}

const SYSTEM_PROMPT = `You are a summarizer. You will receive a JSON object with a user's job search criteria and profile. Your task is to output exactly four short narrative strings (2-3 sentences each max) that represent:

1. lookingFor: What roles and work they're looking for (titles, daily work, level, skills).
2. whereAndHow: Where and how they want to work (locations, remote/hybrid/office, industries).
3. optimizingFor: What they're optimizing for (e.g. compensation, growth vs stability, flexibility). If no data is provided for this, output exactly: "Not specified yet".
4. avoid: What they want to avoid (exclude keywords, deal-breakers). If nothing to avoid, output exactly: "Not specified yet".

RULES (strict):
- Use ONLY the data provided in the input JSON. Do not invent job titles, locations, companies, or preferences.
- If a section has no relevant data in the input, output exactly: "Not specified yet".
- Keep each string to 2-3 sentences maximum. Be concise and human-readable.
- Output valid JSON only, no markdown or code fences. Format: {"lookingFor":"...","whereAndHow":"...","optimizingFor":"...","avoid":"..."}
- Do not add any text before or after the JSON object.`;

function buildPayload(criteria: ScanCriteria | null, profile: UserProfile | null): string {
  const targetTitles = criteria?.targetTitles ?? profile?.targetRoles ?? [];
  const includeKeywords = criteria?.includeKeywords ?? profile?.skills ?? [];
  const excludeKeywords = criteria?.excludeKeywords ?? [];
  const roleLevels = criteria?.roleLevels ?? [];
  const locations = criteria?.locations ?? profile?.locationPrefs?.locations ?? [];
  const workModes = criteria?.workModes ?? profile?.workModePrefs ?? [];
  const industries = criteria?.industries ?? profile?.industryPrefs ?? [];
  const dailyWork = profile?.dailyWork ?? null;
  const compensationMin = criteria?.compensationMin ?? null;
  const compensationMax = criteria?.compensationMax ?? null;
  const riskAppetite = profile?.riskAppetite ?? null;
  const remotePreferred = profile?.locationPrefs?.remotePreferred ?? false;

  const payload = {
    targetTitles,
    includeKeywords,
    excludeKeywords,
    roleLevels,
    locations,
    workModes,
    industries,
    dailyWork,
    compensationMin,
    compensationMax,
    riskAppetite,
    remotePreferred,
  };
  return JSON.stringify(payload);
}

function safeString(value: unknown): string {
  if (value == null || value === '') return FALLBACK;
  const s = String(value).trim();
  return s.length > 0 ? s : FALLBACK;
}

/**
 * Generate four narrative summaries from criteria and profile.
 * Guardrails: only provided data; fallbacks when empty or on parse/API failure.
 */
export async function generateCriteriaSummaries(
  criteria: ScanCriteria | null,
  profile: UserProfile | null
): Promise<CriteriaSummaries> {
  const fallbackSummaries: CriteriaSummaries = {
    lookingFor: FALLBACK,
    whereAndHow: FALLBACK,
    optimizingFor: FALLBACK,
    avoid: FALLBACK,
  };

  const hasAnyData =
    (criteria &&
      (criteria.targetTitles?.length ||
        criteria.includeKeywords?.length ||
        criteria.locations?.length ||
        criteria.workModes?.length ||
        criteria.industries?.length)) ||
    (profile &&
      (profile.targetRoles?.length ||
        profile.skills?.length ||
        profile.dailyWork ||
        profile.locationPrefs?.locations?.length ||
        profile.workModePrefs?.length ||
        profile.industryPrefs?.length));

  if (!hasAnyData) {
    return fallbackSummaries;
  }

  try {
    const userContent = buildPayload(criteria, profile);
    const raw = await gemini.generateText(SYSTEM_PROMPT, userContent, 512);
    const trimmed = raw.trim();
    // Strip markdown code block if present
    const jsonStr = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;

    return {
      lookingFor: safeString(parsed.lookingFor).slice(0, 500),
      whereAndHow: safeString(parsed.whereAndHow).slice(0, 500),
      optimizingFor: safeString(parsed.optimizingFor).slice(0, 500),
      avoid: safeString(parsed.avoid).slice(0, 500),
    };
  } catch (e) {
    console.error('Criteria summary generation failed:', e);
    return fallbackSummaries;
  }
}
