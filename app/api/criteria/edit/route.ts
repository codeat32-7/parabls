// ============================================
// parablr - Criteria Edit by Chat (multi-turn)
// ============================================
// User describes what to change in natural language; AI returns either
// a clarifying question or structured updates. Apply updates then return new summaries.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getScanCriteria, updateScanCriteria, getProfile, updateProfile } from '@/lib/db/supabase';
import { generateCriteriaSummaries } from '@/lib/ai/summaries';
import { gemini } from '@/lib/ai/gemini';
import type { CriteriaSummaries } from '@/lib/ai/summaries';
import type { ScanCriteria } from '@/types';

const SECTION_TITLES: Record<string, string> = {
  lookingFor: "What you're looking for",
  whereAndHow: 'Where and how you want to work',
  optimizingFor: "What you're optimizing for",
  avoid: 'What you want to avoid',
};

/** Allowed criteria fields the model can update. */
const CRITERIA_KEYS = [
  'targetTitles', 'includeKeywords', 'excludeKeywords', 'roleLevels',
  'locations', 'workModes', 'industries', 'compensationMin', 'compensationMax',
] as const;

/** Allowed profile fields (for optimizingFor / lookingFor). */
const PROFILE_KEYS = ['dailyWork', 'riskAppetite'] as const;

function buildEditSystemPrompt(section: string, currentSummary: string, criteriaJson: string, profileJson: string): string {
  const title = SECTION_TITLES[section] ?? section;
  return `You are helping the user edit their job search criteria. The section they are editing is: "${title}".

Current summary for this section: "${currentSummary}"

Current criteria (JSON): ${criteriaJson}
Current profile (relevant, JSON): ${profileJson}

RULES:
1. If the user's intent is unclear or you need one more detail, respond with a short, friendly clarifying question only. Do NOT output JSON. Example: "Do you want to add that role or replace your current targets?"
2. If you understand exactly what to change, respond with ONLY valid JSON, no other text: {"criteria":{...},"profile":{...}}
   - "criteria" may contain only: targetTitles (string[]), includeKeywords (string[]), excludeKeywords (string[]), roleLevels (string[]), locations (string[]), workModes (string[]), industries (string[]), compensationMin (number or null), compensationMax (number or null). Include only the keys that are changing.
   - "profile" may contain only: dailyWork (string or null), riskAppetite (string or null: "stable"|"growth-ok"|"any"). Include only if the edit affects profile.
3. Do not invent data. Only add/remove/change what the user asked for.
4. Output nothing but either (a) one clarifying question, or (b) the JSON object.`;
}

function parseUpdates(raw: string): { criteria?: Partial<ScanCriteria>; profile?: Record<string, unknown> } | null {
  const trimmed = raw.trim();
  const jsonStr = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    const criteria: Partial<ScanCriteria> = {};
    const profile: Record<string, unknown> = {};
    if (parsed.criteria && typeof parsed.criteria === 'object') {
      const c = parsed.criteria as Record<string, unknown>;
      CRITERIA_KEYS.forEach((k) => {
        if (c[k] !== undefined) (criteria as Record<string, unknown>)[k] = c[k];
      });
    }
    if (parsed.profile && typeof parsed.profile === 'object') {
      const p = parsed.profile as Record<string, unknown>;
      PROFILE_KEYS.forEach((k) => {
        if (p[k] !== undefined) profile[k] = p[k];
      });
    }
    if (Object.keys(criteria).length === 0 && Object.keys(profile).length === 0) return null;
    return { criteria: Object.keys(criteria).length ? criteria : undefined, profile: Object.keys(profile).length ? profile : undefined };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { section, messages } = body as { section: string; messages: { role: string; content: string }[] };
    if (!section || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ success: false, error: 'section and messages required' }, { status: 400 });
    }

    const criteria = await getScanCriteria(user.id);
    const profile = await getProfile(user.id);
    const summaries = await generateCriteriaSummaries(criteria, profile);
    const currentSummary =
      section in summaries ? summaries[section as keyof CriteriaSummaries] ?? '' : '';

    const criteriaPayload = criteria
      ? JSON.stringify({
          targetTitles: criteria.targetTitles,
          includeKeywords: criteria.includeKeywords,
          excludeKeywords: criteria.excludeKeywords,
          roleLevels: criteria.roleLevels,
          locations: criteria.locations,
          workModes: criteria.workModes,
          industries: criteria.industries,
          compensationMin: criteria.compensationMin,
          compensationMax: criteria.compensationMax,
        })
      : '{}';
    const profilePayload = profile
      ? JSON.stringify({
          dailyWork: profile.dailyWork,
          riskAppetite: profile.riskAppetite,
        })
      : '{}';

    const conversationText = messages
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const systemPrompt = buildEditSystemPrompt(section, currentSummary, criteriaPayload, profilePayload);
    const userContent = `Conversation so far:\n${conversationText}\n\nApply the user's requested change or ask one short clarifying question.`;

    const responseText = await gemini.generateText(systemPrompt, userContent, 512);
    const updates = parseUpdates(responseText);

    if (updates) {
      if (updates.criteria) {
        await updateScanCriteria(updates.criteria);
      }
      if (updates.profile && profile) {
        await updateProfile(updates.profile as Parameters<typeof updateProfile>[0]);
      }
      const newSummaries = await generateCriteriaSummaries(
        await getScanCriteria(user.id),
        await getProfile(user.id)
      );
      return NextResponse.json({
        success: true,
        type: 'applied',
        summaries: newSummaries,
      });
    }

    return NextResponse.json({
      success: true,
      type: 'question',
      message: responseText.trim() || "What would you like to change?",
    });
  } catch (error) {
    console.error('Criteria edit error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to process edit' },
      { status: 500 }
    );
  }
}
