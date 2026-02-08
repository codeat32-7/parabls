// ============================================
// parablr - Supabase Database Functions
// ============================================

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  UserProfile,
  ScanCriteria,
  Company,
  Job,
  UserJob,
  Resume,
  Conversation,
  ChatMessage,
  PipelineState,
} from '@/types';
import type { CriteriaSummaries } from '@/lib/ai/summaries';

// ============================================
// Profile Operations
// ============================================

export async function getProfile(userId?: string): Promise<UserProfile | null> {
  const supabase = await createClient();
  
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    return null;
  }

  // Normalize location_prefs: DB may store object { locations, ... } or legacy raw array
  const rawLoc = data.location_prefs;
  const locationPrefs: UserProfile['locationPrefs'] =
    Array.isArray(rawLoc)
      ? { locations: rawLoc, willingToRelocate: false, remotePreferred: true }
      : (rawLoc && typeof rawLoc === 'object' && Array.isArray((rawLoc as { locations?: unknown }).locations))
        ? { locations: (rawLoc as { locations: string[] }).locations, willingToRelocate: (rawLoc as { willingToRelocate?: boolean }).willingToRelocate ?? false, remotePreferred: (rawLoc as { remotePreferred?: boolean }).remotePreferred ?? true }
        : { locations: [], willingToRelocate: false, remotePreferred: true };

  return {
    id: data.id,
    email: data.email || '',
    fullName: data.full_name || '',
    currentCompany: data.current_company,
    currentRole: data.current_role,
    yearsExperience: data.years_experience,
    skills: data.skills || [],
    dailyWork: data.daily_work,
    reasonForChange: data.reason_for_change,
    targetRoles: data.target_roles || [],
    locationPrefs,
    industryPrefs: data.industry_prefs || [],
    workModePrefs: data.work_mode_prefs as UserProfile['workModePrefs'],
    riskAppetite: data.risk_appetite as UserProfile['riskAppetite'],
    onboardingComplete: data.onboarding_complete || false,
    passwordSetByUser: data.password_set_by_user ?? false,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function updateProfile(
  updates: Partial<UserProfile>
): Promise<UserProfile> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  const updateData: Record<string, unknown> = {};
  
  if (updates.fullName !== undefined) updateData.full_name = updates.fullName;
  if (updates.currentCompany !== undefined) updateData.current_company = updates.currentCompany;
  if (updates.currentRole !== undefined) updateData.current_role = updates.currentRole;
  if (updates.yearsExperience !== undefined) updateData.years_experience = updates.yearsExperience;
  if (updates.skills !== undefined) updateData.skills = updates.skills;
  if (updates.dailyWork !== undefined) updateData.daily_work = updates.dailyWork;
  if (updates.reasonForChange !== undefined) updateData.reason_for_change = updates.reasonForChange;
  if (updates.targetRoles !== undefined) updateData.target_roles = updates.targetRoles;
  if (updates.locationPrefs !== undefined) updateData.location_prefs = updates.locationPrefs;
  if (updates.industryPrefs !== undefined) updateData.industry_prefs = updates.industryPrefs;
  if (updates.workModePrefs !== undefined) updateData.work_mode_prefs = updates.workModePrefs;
  if (updates.riskAppetite !== undefined) updateData.risk_appetite = updates.riskAppetite;
  if (updates.onboardingComplete !== undefined) updateData.onboarding_complete = updates.onboardingComplete;
  if (updates.passwordSetByUser !== undefined) updateData.password_set_by_user = updates.passwordSetByUser;

  updateData.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email,
      ...updateData,
    }, {
      onConflict: 'id',
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return getProfile(user.id) as Promise<UserProfile>;
}

// ============================================
// Scan Criteria Operations
// ============================================

export async function getScanCriteria(userId?: string): Promise<ScanCriteria | null> {
  const supabase = await createClient();
  
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }

  const { data, error } = await supabase
    .from('scan_criteria')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    targetTitles: data.target_titles || [],
    includeKeywords: data.include_keywords || [],
    excludeKeywords: data.exclude_keywords || [],
    roleLevels: data.role_levels || [],
    timeWindowDays: data.time_window_days || 30,
    locations: data.locations || [],
    workModes: data.work_modes || [],
    industries: data.industries || [],
    domains: data.domains || [],
    compensationMin: data.compensation_min,
    compensationMax: data.compensation_max,
    updatedAt: new Date(data.updated_at),
  };
}

/** Return cached criteria summaries for the user, or null if none or invalid. */
export async function getCriteriaSummaryCache(userId?: string): Promise<CriteriaSummaries | null> {
  const supabase = await createClient();
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }
  const { data, error } = await supabase
    .from('scan_criteria')
    .select('summary_cache')
    .eq('user_id', userId)
    .single();
  if (error || !data?.summary_cache || typeof data.summary_cache !== 'object') return null;
  const raw = data.summary_cache as Record<string, unknown>;
  if (
    typeof raw.lookingFor !== 'string' ||
    typeof raw.whereAndHow !== 'string' ||
    typeof raw.optimizingFor !== 'string' ||
    typeof raw.avoid !== 'string'
  ) return null;
  return {
    lookingFor: raw.lookingFor,
    whereAndHow: raw.whereAndHow,
    optimizingFor: raw.optimizingFor,
    avoid: raw.avoid,
  };
}

/** Store criteria summaries in cache (call after generating). */
export async function setCriteriaSummaryCache(userId: string, summaries: CriteriaSummaries): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from('scan_criteria')
    .update({
      summary_cache: summaries as unknown as Record<string, unknown>,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);
}

export async function updateScanCriteria(
  updates: Partial<ScanCriteria>
): Promise<ScanCriteria> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  const updateData: Record<string, unknown> = {};
  
  if (updates.targetTitles !== undefined) updateData.target_titles = updates.targetTitles;
  if (updates.includeKeywords !== undefined) updateData.include_keywords = updates.includeKeywords;
  if (updates.excludeKeywords !== undefined) updateData.exclude_keywords = updates.excludeKeywords;
  if (updates.roleLevels !== undefined) updateData.role_levels = updates.roleLevels;
  if (updates.timeWindowDays !== undefined) updateData.time_window_days = updates.timeWindowDays;
  if (updates.locations !== undefined) updateData.locations = updates.locations;
  if (updates.workModes !== undefined) updateData.work_modes = updates.workModes;
  if (updates.industries !== undefined) updateData.industries = updates.industries;
  if (updates.domains !== undefined) updateData.domains = updates.domains;
  if (updates.compensationMin !== undefined) updateData.compensation_min = updates.compensationMin;
  if (updates.compensationMax !== undefined) updateData.compensation_max = updates.compensationMax;
  updateData.summary_cache = null;

  updateData.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from('scan_criteria')
    .upsert({
      user_id: user.id,
      ...updateData,
    }, {
      onConflict: 'user_id',
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return getScanCriteria(user.id) as Promise<ScanCriteria>;
}

/** Build partial scan criteria from profile (for seeding or syncing from onboarding data). */
export function buildScanCriteriaFromProfile(profile: UserProfile): Partial<ScanCriteria> {
  const workModes: typeof profile.workModePrefs =
    profile.workModePrefs?.length > 0
      ? profile.workModePrefs
      : profile.locationPrefs?.remotePreferred
        ? ['remote']
        : [];
  return {
    targetTitles: profile.targetRoles?.length ? profile.targetRoles : [],
    includeKeywords: profile.skills?.length ? profile.skills : [],
    locations: profile.locationPrefs?.locations ?? [],
    workModes,
    industries: profile.industryPrefs ?? [],
  };
}

// ============================================
// Company Operations
// ============================================

export async function getCompanies(): Promise<Company[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .order('name');

  if (error || !data) {
    return [];
  }

  return data.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    sectors: c.sectors || [],
    hqLocation: c.hq_location,
    stage: c.stage as Company['stage'],
    employeeRange: c.employee_range,
    atsType: c.ats_type as Company['atsType'],
    atsIdentifier: c.ats_identifier,
    careerPageUrl: c.career_page_url,
    logoUrl: c.logo_url,
    linkedinUrl: c.linkedin_url,
    glassdoorUrl: c.glassdoor_url,
    addedBy: c.added_by as Company['addedBy'],
    lastScannedAt: c.last_scanned_at ? new Date(c.last_scanned_at) : null,
    jobCount: c.job_count || 0,
    createdAt: new Date(c.created_at),
  }));
}

/**
 * Get companies by ATS type for sync. Returns id and atsIdentifier only; filters out null identifiers.
 */
export async function getCompaniesByAtsType(
  atsType: string
): Promise<{ id: string; atsIdentifier: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .select('id, ats_identifier')
    .eq('ats_type', atsType);

  if (error || !data) {
    return [];
  }

  return data
    .filter((row): row is { id: string; ats_identifier: string } => row.ats_identifier != null)
    .map((row) => ({ id: row.id, atsIdentifier: row.ats_identifier }));
}

export async function getCompanyById(id: string): Promise<Company | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    sectors: data.sectors || [],
    hqLocation: data.hq_location,
    stage: data.stage as Company['stage'],
    employeeRange: data.employee_range,
    atsType: data.ats_type as Company['atsType'],
    atsIdentifier: data.ats_identifier,
    careerPageUrl: data.career_page_url,
    logoUrl: data.logo_url,
    linkedinUrl: data.linkedin_url,
    glassdoorUrl: data.glassdoor_url,
    addedBy: data.added_by as Company['addedBy'],
    lastScannedAt: data.last_scanned_at ? new Date(data.last_scanned_at) : null,
    jobCount: data.job_count || 0,
    createdAt: new Date(data.created_at),
  };
}

export async function addCompany(company: Omit<Company, 'id' | 'createdAt'>): Promise<Company> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .insert({
      name: company.name,
      slug: company.slug,
      description: company.description,
      sectors: company.sectors,
      hq_location: company.hqLocation,
      stage: company.stage,
      employee_range: company.employeeRange,
      ats_type: company.atsType,
      ats_identifier: company.atsIdentifier,
      career_page_url: company.careerPageUrl,
      logo_url: company.logoUrl,
      linkedin_url: company.linkedinUrl,
      glassdoor_url: company.glassdoorUrl,
      added_by: company.addedBy,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return getCompanyById(data.id) as Promise<Company>;
}

export async function getCompanyByAtsIdentifier(
  atsType: string,
  atsIdentifier: string
): Promise<Company | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('companies')
    .select('*')
    .eq('ats_type', atsType)
    .eq('ats_identifier', atsIdentifier)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    sectors: data.sectors || [],
    hqLocation: data.hq_location,
    stage: data.stage as Company['stage'],
    employeeRange: data.employee_range,
    atsType: data.ats_type as Company['atsType'],
    atsIdentifier: data.ats_identifier,
    careerPageUrl: data.career_page_url,
    logoUrl: data.logo_url,
    linkedinUrl: data.linkedin_url,
    glassdoorUrl: data.glassdoor_url,
    addedBy: data.added_by as Company['addedBy'],
    lastScannedAt: data.last_scanned_at ? new Date(data.last_scanned_at) : null,
    jobCount: data.job_count || 0,
    createdAt: new Date(data.created_at),
  };
}

/** Get or create company by ATS identifier. Uses admin for insert/update. */
export async function upsertCompanyByAts(
  atsType: string,
  atsIdentifier: string,
  payload: { name: string; slug?: string; careerPageUrl?: string }
): Promise<Company> {
  const existing = await getCompanyByAtsIdentifier(atsType, atsIdentifier);
  const slug = payload.slug ?? `${atsType}-${atsIdentifier}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const careerPageUrl = payload.careerPageUrl ?? (atsType === 'greenhouse' ? `https://boards.greenhouse.io/${atsIdentifier}` : null);

  const supabase = createAdminClient();
  if (existing) {
    await supabase
      .from('companies')
      .update({
        name: payload.name,
        last_scanned_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    return getCompanyById(existing.id) as Promise<Company>;
  }

  const { data, error } = await supabase
    .from('companies')
    .insert({
      name: payload.name,
      slug,
      ats_type: atsType,
      ats_identifier: atsIdentifier,
      career_page_url: careerPageUrl,
      added_by: 'auto',
      job_count: 0,
    })
    .select('id')
    .single();

  if (error) throw error;
  return getCompanyById(data.id) as Promise<Company>;
}

// ============================================
// Job Operations
// ============================================

export async function getJobs(): Promise<Job[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .order('posted_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((j) => mapJobRow(j as Record<string, unknown>));
}

function mapJobRow(j: Record<string, unknown>): Job {
  return {
  id: j.id as string,
  companyId: j.company_id as string,
  externalId: j.external_id as string,
  title: j.title as string,
  description: j.description as string,
  location: j.location as string | null,
  workMode: (j.work_mode as Job['workMode']) ?? null,
  department: j.department as string | null,
  seniorityLevel: j.seniority_level as string | null,
  requiredSkills: (j.required_skills as string[]) || [],
  niceToHaveSkills: (j.nice_to_have_skills as string[]) || [],
  responsibilities: (j.responsibilities as string[]) || [],
  salaryRange: j.salary_range as string | null,
  externalUrl: (j.external_url as string | null) ?? '',
  source: j.source as string,
  postedAt: j.posted_at ? new Date(j.posted_at as string) : null,
  scrapedAt: new Date(j.scraped_at as string),
  };
}

export async function getJobsBatch(offset: number, limit: number): Promise<Job[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .order('posted_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) {
    return [];
  }

  return data.map((j) => mapJobRow(j as Record<string, unknown>));
}

export async function getJobsByIds(ids: string[]): Promise<Job[]> {
  if (ids.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .in('id', ids);
  if (error || !data) return [];
  return data.map((j) => mapJobRow(j as Record<string, unknown>));
}

export async function addJobs(jobs: Omit<Job, 'id' | 'scrapedAt'>[]): Promise<Job[]> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('jobs')
    .insert(
      jobs.map((j) => ({
        company_id: j.companyId,
        external_id: j.externalId,
        title: j.title,
        description: j.description,
        location: j.location,
        work_mode: j.workMode,
        department: j.department,
        seniority_level: j.seniorityLevel,
        required_skills: j.requiredSkills,
        nice_to_have_skills: j.niceToHaveSkills,
        responsibilities: j.responsibilities,
        salary_range: j.salaryRange,
        external_url: j.externalUrl,
        source: j.source,
        posted_at: j.postedAt?.toISOString(),
      }))
    )
    .select();

  if (error) {
    throw error;
  }

  return getJobs();
}

/** Upsert jobs by (company_id, external_id). Uses admin client for RLS bypass. */
export async function upsertJobs(jobs: Omit<Job, 'id' | 'scrapedAt'>[]): Promise<void> {
  if (jobs.length === 0) return;
  const supabase = createAdminClient();
  const rows = jobs.map((j) => ({
    company_id: j.companyId,
    external_id: j.externalId,
    title: j.title,
    description: j.description,
    location: j.location,
    work_mode: j.workMode,
    department: j.department,
    seniority_level: j.seniorityLevel,
    required_skills: j.requiredSkills,
    nice_to_have_skills: j.niceToHaveSkills,
    responsibilities: j.responsibilities,
    salary_range: j.salaryRange,
    external_url: j.externalUrl,
    source: j.source,
    posted_at: j.postedAt?.toISOString() ?? null,
  }));
  const { error } = await supabase
    .from('jobs')
    .upsert(rows, { onConflict: 'company_id,external_id', ignoreDuplicates: false });
  if (error) throw error;
}

// ============================================
// User Job Operations
// ============================================

export async function getUserJobs(userId?: string): Promise<UserJob[]> {
  const supabase = await createClient();
  
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    userId = user.id;
  }

  const { data, error } = await supabase
    .from('user_jobs')
    .select(`
      *,
      jobs (*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((uj) => ({
    id: uj.id,
    userId: uj.user_id,
    jobId: uj.job_id,
    job: uj.jobs ? {
      id: uj.jobs.id,
      companyId: uj.jobs.company_id,
      externalId: uj.jobs.external_id,
      title: uj.jobs.title,
      description: uj.jobs.description,
      location: uj.jobs.location,
      workMode: uj.jobs.work_mode,
      department: uj.jobs.department,
      seniorityLevel: uj.jobs.seniority_level,
      requiredSkills: uj.jobs.required_skills || [],
      niceToHaveSkills: uj.jobs.nice_to_have_skills || [],
      responsibilities: uj.jobs.responsibilities || [],
      salaryRange: uj.jobs.salary_range,
      externalUrl: uj.jobs.external_url,
      source: uj.jobs.source,
      postedAt: uj.jobs.posted_at ? new Date(uj.jobs.posted_at) : null,
      scrapedAt: new Date(uj.jobs.scraped_at),
    } : undefined,
    status: uj.status as UserJob['status'],
    fitScore: uj.fit_score as UserJob['fitScore'],
    fitReasoning: uj.fit_reasoning,
    skillMatch: uj.skill_match as UserJob['skillMatch'],
    rejectionReason: uj.rejection_reason as UserJob['rejectionReason'],
    rejectionNotes: uj.rejection_notes,
    createdAt: new Date(uj.created_at),
    updatedAt: new Date(uj.updated_at),
  }));
}

export async function getUserJobsByStatus(status: string, userId?: string): Promise<UserJob[]> {
  const allJobs = await getUserJobs(userId);
  return allJobs.filter((uj) => uj.status === status);
}

/** Jobs that are on Intelligence: user_jobs with fit_score in (strong_fit, good_fit), paginated. */
export async function getIntelligenceJobsBatch(
  offset: number,
  limit: number,
  userId?: string
): Promise<(Job & { status: string | null; fitScore: UserJob['fitScore']; fitReasoning: string | null; skillMatch: UserJob['skillMatch'] })[]> {
  const supabase = await createClient();
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    userId = user.id;
  }
  const { data, error } = await supabase
    .from('user_jobs')
    .select('*, jobs(*)')
    .eq('user_id', userId)
    .in('fit_score', ['strong_fit', 'good_fit'])
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error || !data) return [];
  return data
    .filter((uj): uj is typeof uj & { jobs: NonNullable<typeof uj.jobs> } => uj.jobs != null)
    .map((uj) => {
      const j = uj.jobs as Record<string, unknown>;
      return {
        ...mapJobRow(j),
        status: uj.status as string,
        fitScore: uj.fit_score as UserJob['fitScore'],
        fitReasoning: uj.fit_reasoning as string | null,
        skillMatch: uj.skill_match as UserJob['skillMatch'],
      };
    });
}

export async function updateUserJob(
  jobId: string,
  updates: Partial<UserJob>
): Promise<UserJob | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  const updateData: Record<string, unknown> = {};
  
  if (updates.status !== undefined) updateData.status = updates.status;
  if (updates.fitScore !== undefined) updateData.fit_score = updates.fitScore;
  if (updates.fitReasoning !== undefined) updateData.fit_reasoning = updates.fitReasoning;
  if (updates.skillMatch !== undefined) updateData.skill_match = updates.skillMatch;
  if (updates.rejectionReason !== undefined) updateData.rejection_reason = updates.rejectionReason;
  if (updates.rejectionNotes !== undefined) updateData.rejection_notes = updates.rejectionNotes;
  
  updateData.updated_at = new Date().toISOString();

  // Check if user_job exists
  const { data: existing } = await supabase
    .from('user_jobs')
    .select('id')
    .eq('user_id', user.id)
    .eq('job_id', jobId)
    .single();

  if (existing) {
    // Update existing
    const { error } = await supabase
      .from('user_jobs')
      .update(updateData)
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return getUserJobs(user.id).then((jobs) => jobs.find((j) => j.jobId === jobId) || null);
  } else {
    // Create new
    const { error } = await supabase
      .from('user_jobs')
      .insert({
        user_id: user.id,
        job_id: jobId,
        ...updateData,
      })
      .select()
      .single();

    if (error) throw error;
    return getUserJobs(user.id).then((jobs) => jobs.find((j) => j.jobId === jobId) || null);
  }
}

// ============================================
// Resume Operations
// ============================================

export async function getResume(userId?: string): Promise<Resume | null> {
  const supabase = await createClient();
  
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }

  const { data, error } = await supabase
    .from('resumes')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    summary: data.summary,
    experience: data.experience || [],
    education: data.education || [],
    skillsSection: data.skills_section,
    projects: data.projects || [],
    certifications: data.certifications || [],
    publicSlug: data.public_slug,
    isPublic: data.is_public || false,
    updatedAt: new Date(data.updated_at),
  };
}

export async function updateResume(updates: Partial<Resume>): Promise<Resume> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  const updateData: Record<string, unknown> = {};
  
  if (updates.summary !== undefined) updateData.summary = updates.summary;
  if (updates.experience !== undefined) updateData.experience = updates.experience;
  if (updates.education !== undefined) updateData.education = updates.education;
  if (updates.skillsSection !== undefined) updateData.skills_section = updates.skillsSection;
  if (updates.projects !== undefined) updateData.projects = updates.projects;
  if (updates.certifications !== undefined) updateData.certifications = updates.certifications;
  if (updates.publicSlug !== undefined) updateData.public_slug = updates.publicSlug;
  if (updates.isPublic !== undefined) updateData.is_public = updates.isPublic;
  
  updateData.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from('resumes')
    .upsert({
      user_id: user.id,
      ...updateData,
    }, {
      onConflict: 'user_id',
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return getResume(user.id) as Promise<Resume>;
}

// ============================================
// Pipeline State Operations
// ============================================

function mapPipelineStateRow(data: Record<string, unknown>): PipelineState {
  return {
    id: data.id as string,
    userId: data.user_id as string,
    runId: data.run_id as string,
    startedAt: new Date(data.started_at as string),
    lastStage: (data.last_stage as PipelineState['lastStage']) ?? null,
    cheapProcessed: (data.cheap_processed as number) ?? 0,
    cheapPassed: (data.cheap_passed as number) ?? 0,
    mediumProcessed: (data.medium_processed as number) ?? 0,
    mediumPassed: (data.medium_passed as number) ?? 0,
    expensiveProcessed: (data.expensive_processed as number) ?? 0,
    intelligencePushed: (data.intelligence_pushed as number) ?? 0,
    status: (data.status as PipelineState['status']) ?? 'idle',
    pendingCheapJobIds: (data.pending_cheap_job_ids as string[]) ?? [],
    pendingMediumJobIds: (data.pending_medium_job_ids as string[]) ?? [],
    pendingExpensiveJobIds: (data.pending_expensive_job_ids as string[]) ?? [],
    lastMediumPassedJobIds: (data.last_medium_passed_job_ids as string[]) ?? [],
    updatedAt: new Date(data.updated_at as string),
  };
}

export async function getPipelineState(userId?: string): Promise<PipelineState | null> {
  const supabase = await createClient();
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }
  const { data, error } = await supabase
    .from('pipeline_state')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error || !data) return null;
  return mapPipelineStateRow(data as Record<string, unknown>);
}

export type PipelineStateUpdate = Partial<{
  runId: string;
  lastStage: PipelineState['lastStage'];
  cheapProcessed: number;
  cheapPassed: number;
  mediumProcessed: number;
  mediumPassed: number;
  expensiveProcessed: number;
  intelligencePushed: number;
  status: PipelineState['status'];
  pendingCheapJobIds: string[];
  pendingMediumJobIds: string[];
  pendingExpensiveJobIds: string[];
  lastMediumPassedJobIds: string[];
}>;

export async function upsertPipelineState(
  userId: string,
  updates: PipelineStateUpdate
): Promise<PipelineState> {
  const supabase = await createClient();
  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (updates.runId !== undefined) updateData.run_id = updates.runId;
  if (updates.lastStage !== undefined) updateData.last_stage = updates.lastStage;
  if (updates.cheapProcessed !== undefined) updateData.cheap_processed = updates.cheapProcessed;
  if (updates.cheapPassed !== undefined) updateData.cheap_passed = updates.cheapPassed;
  if (updates.mediumProcessed !== undefined) updateData.medium_processed = updates.mediumProcessed;
  if (updates.mediumPassed !== undefined) updateData.medium_passed = updates.mediumPassed;
  if (updates.expensiveProcessed !== undefined) updateData.expensive_processed = updates.expensiveProcessed;
  if (updates.intelligencePushed !== undefined) updateData.intelligence_pushed = updates.intelligencePushed;
  if (updates.status !== undefined) updateData.status = updates.status;
  if (updates.pendingCheapJobIds !== undefined) updateData.pending_cheap_job_ids = updates.pendingCheapJobIds;
  if (updates.pendingMediumJobIds !== undefined) updateData.pending_medium_job_ids = updates.pendingMediumJobIds;
  if (updates.pendingExpensiveJobIds !== undefined) updateData.pending_expensive_job_ids = updates.pendingExpensiveJobIds;
  if (updates.lastMediumPassedJobIds !== undefined) updateData.last_medium_passed_job_ids = updates.lastMediumPassedJobIds;

  const { data, error } = await supabase
    .from('pipeline_state')
    .upsert(
      { user_id: userId, ...updateData },
      { onConflict: 'user_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return mapPipelineStateRow(data as Record<string, unknown>);
}

export async function resetPipelineState(userId: string): Promise<PipelineState> {
  return upsertPipelineState(userId, {
    runId: crypto.randomUUID(),
    lastStage: null,
    cheapProcessed: 0,
    cheapPassed: 0,
    mediumProcessed: 0,
    mediumPassed: 0,
    expensiveProcessed: 0,
    intelligencePushed: 0,
    status: 'idle',
    pendingCheapJobIds: [],
    pendingMediumJobIds: [],
    pendingExpensiveJobIds: [],
    lastMediumPassedJobIds: [],
  });
}

// ============================================
// Conversation Operations
// ============================================

export async function getConversation(userId?: string): Promise<Conversation | null> {
  const supabase = await createClient();
  
  if (!userId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    userId = user.id;
  }

  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    messages: data.messages as ChatMessage[],
    createdAt: new Date(data.created_at),
  };
}

export async function addMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  const newMessage: ChatMessage = {
    ...message,
    id: `msg-${Date.now()}`,
    timestamp: new Date(),
  };

  // Get or create conversation
  const { data: existing } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const messages = existing?.messages || [];
  messages.push(newMessage);

  if (existing) {
    await supabase
      .from('conversations')
      .update({ messages })
      .eq('id', existing.id);
  } else {
    await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        messages,
      });
  }

  return newMessage;
}

export async function clearConversation(): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Not authenticated');
  }

  await supabase
    .from('conversations')
    .delete()
    .eq('user_id', user.id);
}

// ============================================
// Guest Session Operations (for pre-account conversation)
// ============================================

export async function getGuestSession(sessionId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('guest_sessions')
    .select('*')
    .eq('session_id', sessionId)
    .single();

  if (error || !data) {
    return null;
  }

  // Check if expired
  if (new Date(data.expires_at) < new Date()) {
    await supabase.from('guest_sessions').delete().eq('id', data.id);
    return null;
  }

  return data;
}

export async function saveGuestSession(
  sessionId: string,
  conversation: ChatMessage[],
  extractedData: Record<string, unknown>
) {
  const supabase = await createClient();
  
  const { data: existing } = await supabase
    .from('guest_sessions')
    .select('id')
    .eq('session_id', sessionId)
    .single();

  const sessionData = {
    session_id: sessionId,
    conversation: conversation as unknown[],
    extracted_data: extractedData,
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
  };

  if (existing) {
    await supabase
      .from('guest_sessions')
      .update(sessionData)
      .eq('id', existing.id);
  } else {
    await supabase
      .from('guest_sessions')
      .insert(sessionData);
  }
}

export async function deleteGuestSession(sessionId: string) {
  const supabase = await createClient();
  await supabase
    .from('guest_sessions')
    .delete()
    .eq('session_id', sessionId);
}

// Keep seedCompanies for initial data
export async function seedCompanies(): Promise<void> {
  // This can be called manually or via API route
  // Companies will be seeded via Supabase dashboard or migration
}
