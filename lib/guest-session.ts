// ============================================
// parablr - Guest Session Management
// ============================================

import { ChatMessage } from '@/types';

const SESSION_ID_KEY = 'parablr_guest_session_id';
const SESSION_DATA_KEY = 'parablr_guest_data';

export interface GuestSessionData {
  sessionId: string;
  conversation: ChatMessage[];
  extractedData: Record<string, unknown>;
}

// Generate or get existing session ID
export function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') {
    return `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  let sessionId = localStorage.getItem(SESSION_ID_KEY);
  if (!sessionId) {
    sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(SESSION_ID_KEY, sessionId);
  }
  return sessionId;
}

// Save guest session locally
export function saveGuestSessionLocal(data: GuestSessionData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SESSION_DATA_KEY, JSON.stringify(data));
}

// Load guest session from local storage
export function loadGuestSessionLocal(): GuestSessionData | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(SESSION_DATA_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

// Clear guest session (local only; call deleteGuestSessionRemote first to clear Supabase)
export function clearGuestSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_ID_KEY);
  localStorage.removeItem(SESSION_DATA_KEY);
}

// Delete guest session from Supabase (so it is not restored on other devices or later)
export async function deleteGuestSessionRemote(sessionId: string): Promise<void> {
  try {
    await fetch(`/api/guest-session?sessionId=${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
  } catch (error) {
    console.error('Failed to delete guest session from server:', error);
  }
}

// Save to Supabase (via API). Throws if save fails so create-account is not called with missing session.
export async function saveGuestSessionRemote(
  sessionId: string,
  conversation: ChatMessage[],
  extractedData: Record<string, unknown>
): Promise<void> {
  const response = await fetch('/api/guest-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, conversation, extractedData }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    console.error('Failed to save guest session to server:', response.status, err);
    throw new Error('Failed to save your conversation. Please try again.');
  }
}

// Load from Supabase (via API)
export async function loadGuestSessionRemote(sessionId: string): Promise<GuestSessionData | null> {
  try {
    const response = await fetch(`/api/guest-session?sessionId=${sessionId}`);
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    if (!data.success || !data.data) {
      return null;
    }

    return {
      sessionId,
      conversation: data.data.conversation || [],
      extractedData: data.data.extractedData || {},
    };
  } catch (error) {
    console.error('Failed to load guest session from server:', error);
    return null;
  }
}

// Minimal data needed to create an account — name and email. Rest can be added on platform when they scan.
export function hasMinimalDataForAccount(extractedData: Record<string, unknown>): boolean {
  return !!(extractedData.name && extractedData.email);
}

// Check if we have all required data for full profile (used when we have full onboarding)
export function hasRequiredData(extractedData: Record<string, unknown>): boolean {
  return !!(
    extractedData.name &&
    extractedData.email &&
    extractedData.currentCompany &&
    extractedData.currentRole
  );
}

// Check if we have mandatory search data (for basic job search)
export function hasMandatorySearchData(extractedData: Record<string, unknown>): boolean {
  const targetRoles = extractedData.targetRoles;
  const hasTargetRoles = Array.isArray(targetRoles) && targetRoles.length > 0;
  const hasDailyWork = !!extractedData.dailyWork;
  const hasYearsExperience = typeof extractedData.yearsExperience === 'number' && extractedData.yearsExperience > 0;
  
  return hasTargetRoles && hasDailyWork && hasYearsExperience;
}
