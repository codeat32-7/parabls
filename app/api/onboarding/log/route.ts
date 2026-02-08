/**
 * Client-facing log endpoint for onboarding flow (e.g. client_ready_for_account).
 * Only allows whitelisted event types; no PII in payload.
 */

import { NextRequest, NextResponse } from 'next/server';
import { logOnboardingEvent } from '@/lib/onboarding-log';

const ALLOWED_CLIENT_EVENTS = new Set(['client_ready_for_account']);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, eventType, payload } = body;

    if (!sessionId || typeof sessionId !== 'string' || sessionId.length > 256) {
      return NextResponse.json(
        { success: false, error: 'Valid sessionId required' },
        { status: 400 }
      );
    }
    if (!eventType || !ALLOWED_CLIENT_EVENTS.has(eventType)) {
      return NextResponse.json(
        { success: false, error: 'Invalid or disallowed eventType' },
        { status: 400 }
      );
    }

    const safePayload =
      payload && typeof payload === 'object' && !Array.isArray(payload)
        ? { hasName: !!payload.hasName, hasEmail: !!payload.hasEmail }
        : undefined;

    await logOnboardingEvent(sessionId, eventType as 'client_ready_for_account', {
      payload: safePayload,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Onboarding log API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to log' },
      { status: 500 }
    );
  }
}
