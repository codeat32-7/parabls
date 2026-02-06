// ============================================
// ScoutOne - Auth Helpers
// ============================================

import { createClient } from './server';
import { createClient as createBrowserClient } from './client';
import { createAdminClient } from './admin';

// ============================================
// Server-side: Get current user
// ============================================

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

// ============================================
// Server-side: Get user profile
// ============================================

export async function getUserProfile(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

// ============================================
// Server-side: Sign up with email/password
// ============================================

export async function signUp(email: string, password: string, fullName: string) {
  // Use Supabase REST API directly for server-side signup
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/signup`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      },
      body: JSON.stringify({
        email,
        password,
        data: {
          full_name: fullName,
        },
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    return { user: null, error: data };
  }

  return { user: data.user || data, error: null };
}

// ============================================
// Client-side: Sign in with email/password
// ============================================

export async function signIn(email: string, password: string) {
  const supabase = createBrowserClient();
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// Client-side: Sign out
// ============================================

export async function signOut() {
  const supabase = createBrowserClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

// ============================================
// Create profile from guest session data
// ============================================

export async function createProfileFromGuestSession(
  userId: string,
  guestSessionData: Record<string, unknown>
) {
  const supabase = createAdminClient();

  const profileData = {
    id: userId,
    email: guestSessionData.email as string,
    full_name: guestSessionData.name as string,
    current_company: guestSessionData.currentCompany as string | null,
    current_role: guestSessionData.currentRole as string | null,
    years_experience: guestSessionData.yearsExperience as number | null,
    skills: (guestSessionData.skills as string[]) || [],
    daily_work: guestSessionData.dailyWork as string | null,
    reason_for_change: guestSessionData.reasonForChange as string | null,
    target_roles: (guestSessionData.targetRoles as string[]) || [],
    location_prefs: guestSessionData.locationPrefs || {
      locations: [],
      willingToRelocate: false,
      remotePreferred: true,
    },
    industry_prefs: (guestSessionData.industryPrefs as string[]) || [],
    work_mode_prefs: (guestSessionData.workModePrefs as string[]) || [],
    risk_appetite: guestSessionData.riskAppetite as string | null,
    onboarding_complete: true,
  };

  const { data, error } = await supabase
    .from('profiles')
    .insert(profileData)
    .select()
    .single();

  if (error) {
    throw error;
  }

  // Save conversation if present (non-fatal; profile is already created)
  if (guestSessionData.conversation && Array.isArray(guestSessionData.conversation)) {
    const messages = (guestSessionData.conversation as unknown[]).map((m: unknown) => {
      const msg = m as Record<string, unknown>;
      return {
        ...msg,
        timestamp: msg.timestamp instanceof Date ? msg.timestamp.toISOString() : msg.timestamp,
      };
    });
    const { error: convError } = await supabase.from('conversations').insert({
      user_id: userId,
      messages,
    });
    if (convError) {
      console.error('Conversation save error (non-fatal):', convError);
    }
  }

  return data;
}
