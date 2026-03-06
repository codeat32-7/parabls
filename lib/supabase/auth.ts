// ============================================
// parablr - Auth Helpers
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

  const rawYears = guestSessionData.yearsExperience;
  const years_experience =
    rawYears == null || rawYears === ''
      ? null
      : Math.floor(Number(rawYears));

  const profileData = {
    id: userId,
    email: guestSessionData.email as string,
    full_name: guestSessionData.name as string,
    current_company: guestSessionData.currentCompany as string | null,
    current_role: guestSessionData.currentRole as string | null,
    years_experience: Number.isFinite(years_experience) ? years_experience : null,
    skills: (guestSessionData.skills as string[]) || [],
    daily_work: guestSessionData.dailyWork as string | null,
    reason_for_change: guestSessionData.reasonForChange as string | null,
    target_roles: (guestSessionData.targetRoles as string[]) || [],
    location_prefs: (() => {
      const lp = guestSessionData.locationPrefs;
      if (Array.isArray(lp)) return { locations: lp, willingToRelocate: false, remotePreferred: true };
      if (lp && typeof lp === 'object' && 'locations' in lp) return lp;
      return { locations: [], willingToRelocate: false, remotePreferred: true };
    })(),
    industry_prefs: (guestSessionData.industryPrefs as string[]) || [],
    work_mode_prefs: (guestSessionData.workModePrefs as string[]) || [],
    risk_appetite: guestSessionData.riskAppetite as string | null,
    onboarding_complete: true,
    password_set_by_user: false,
  };

  const { data, error } = await supabase
    .from('profiles')
    .upsert(profileData, { onConflict: 'id' })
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

  // Seed scan_criteria from onboarding (AI-first: criteria pre-filled from conversation)
  const criteriaError = await createScanCriteriaFromGuestSession(userId, guestSessionData, supabase);
  if (criteriaError) {
    console.error('Scan criteria seed error (non-fatal):', criteriaError);
  }

  // Seed resume from onboarding (AI-first: resume pre-filled from conversation)
  const resumeError = await createResumeFromGuestSession(userId, guestSessionData, supabase);
  if (resumeError) {
    console.error('Resume seed error (non-fatal):', resumeError);
  }

  return data;
}

// ============================================
// Seed scan_criteria from guest session (onboarding → criteria)
// ============================================

async function createScanCriteriaFromGuestSession(
  userId: string,
  guestSessionData: Record<string, unknown>,
  supabase: ReturnType<typeof createAdminClient>
): Promise<Error | null> {
  const targetRoles = (guestSessionData.targetRoles as string[]) || [];
  const targetRoleSynonyms = (guestSessionData.targetRoleSynonyms as string[]) || [];
  const functionalKeywords = (guestSessionData.functionalKeywords as string[]) || [];
  const skills = (guestSessionData.skills as string[]) || [];
  const rawLocPrefs = guestSessionData.locationPrefs;
  const locations = Array.isArray(rawLocPrefs)
    ? rawLocPrefs
    : Array.isArray((rawLocPrefs as { locations?: string[] } | undefined)?.locations)
      ? (rawLocPrefs as { locations: string[] }).locations
      : [];
  const locationPrefsObj = (rawLocPrefs && typeof rawLocPrefs === 'object' && !Array.isArray(rawLocPrefs)) ? (rawLocPrefs as { remotePreferred?: boolean }) : undefined;
  let workModes = (guestSessionData.workModePrefs as string[]) || [];
  if (workModes.length === 0 && locationPrefsObj?.remotePreferred === true) {
    workModes = ['remote'];
  }
  const industryPrefs = (guestSessionData.industryPrefs as string[]) || [];
  const roleLevels = (guestSessionData.roleLevels as string[]) || [];
  const excludeKeywords = (guestSessionData.excludeKeywords as string[]) || [];

  // target_titles = explicit roles + AI-expanded synonyms (wider net for job matching)
  const allTargetTitles = [...new Set([...targetRoles, ...targetRoleSynonyms])];
  // include_keywords = functional job-title words (NOT tool names — those belong only in expensive pass)
  const allIncludeKeywords = functionalKeywords.length > 0 ? functionalKeywords : skills;

  const { error } = await supabase
    .from('scan_criteria')
    .upsert(
      {
        user_id: userId,
        target_titles: allTargetTitles.length > 0 ? allTargetTitles : [],
        include_keywords: allIncludeKeywords.length > 0 ? allIncludeKeywords : [],
        exclude_keywords: excludeKeywords.length > 0 ? excludeKeywords : [],
        role_levels: roleLevels.length > 0 ? roleLevels : [],
        time_window_days: 30,
        locations,
        work_modes: workModes.length > 0 ? workModes : [],
        industries: industryPrefs.length > 0 ? industryPrefs : [],
        domains: [],
        compensation_min: null,
        compensation_max: null,
      },
      { onConflict: 'user_id' }
    );

  return error ? new Error(error.message) : null;
}

// ============================================
// Seed resume from guest session (onboarding → resume)
// ============================================

async function createResumeFromGuestSession(
  userId: string,
  guestSessionData: Record<string, unknown>,
  supabase: ReturnType<typeof createAdminClient>
): Promise<Error | null> {
  const currentCompany = (guestSessionData.currentCompany as string) || '';
  const currentRole = (guestSessionData.currentRole as string) || '';
  const dailyWork = (guestSessionData.dailyWork as string) || null;
  const skills = (guestSessionData.skills as string[]) || [];
  const yearsExperience = guestSessionData.yearsExperience as number | null;

  const summary =
    [currentRole, currentCompany, dailyWork].filter(Boolean).join('. ') ||
    'Profile generated from onboarding conversation.';

  const experienceEntry = {
    id: `onboarding-${userId.slice(0, 8)}`,
    company: currentCompany || 'Current company',
    title: currentRole || 'Current role',
    location: null as string | null,
    startDate: 'Prior',
    endDate: 'Present',
    current: true,
    bullets: dailyWork ? [dailyWork] : yearsExperience != null ? [`${yearsExperience} years of experience.`] : [],
  };

  const skillsSection = {
    technical: skills,
    tools: [] as string[],
    soft: [] as string[],
    languages: [] as string[],
  };

  const { error } = await supabase.from('resumes').insert({
    user_id: userId,
    summary,
    experience: [experienceEntry],
    education: [],
    skills_section: skillsSection,
    projects: [],
    certifications: [],
  });

  return error ? new Error(error.message) : null;
}
