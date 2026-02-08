/**
 * Onboarding flow logging – track account-creation steps for debugging.
 * Writes to onboarding_flow_logs via admin client (bypasses RLS).
 */

import { createAdminClient } from '@/lib/supabase/admin';

export type OnboardingEventType =
  | 'client_ready_for_account'
  | 'create_account_started'
  | 'guest_session_found'
  | 'guest_session_missing'
  | 'user_created'
  | 'user_create_error'
  | 'profile_created'
  | 'profile_error'
  | 'create_account_success'
  | 'create_account_error';

export async function logOnboardingEvent(
  sessionId: string,
  eventType: OnboardingEventType,
  options?: { message?: string; payload?: Record<string, unknown> }
): Promise<void> {
  try {
    const supabase = createAdminClient();
    await supabase.from('onboarding_flow_logs').insert({
      session_id: sessionId,
      event_type: eventType,
      message: options?.message ?? null,
      payload: options?.payload ?? {},
    });
  } catch (err) {
    console.error('[parablr] onboarding log write failed', { sessionId, eventType, err });
  }
}
