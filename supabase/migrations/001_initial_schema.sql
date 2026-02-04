-- ============================================
-- ScoutOne - Database Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Profiles (extends Supabase auth.users)
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  current_company TEXT,
  "current_role" TEXT,
  years_experience INTEGER,
  skills TEXT[] DEFAULT '{}',
  daily_work TEXT,
  reason_for_change TEXT,
  target_roles TEXT[] DEFAULT '{}',
  location_prefs JSONB DEFAULT '{"locations": [], "willingToRelocate": false, "remotePreferred": true}',
  industry_prefs TEXT[] DEFAULT '{}',
  work_mode_prefs TEXT[] DEFAULT '{}',
  risk_appetite TEXT,
  onboarding_complete BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Conversations (onboarding chat history)
-- ============================================

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  messages JSONB[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Scan Criteria
-- ============================================

CREATE TABLE IF NOT EXISTS scan_criteria (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  target_titles TEXT[] DEFAULT '{}',
  include_keywords TEXT[] DEFAULT '{}',
  exclude_keywords TEXT[] DEFAULT '{}',
  role_levels TEXT[] DEFAULT '{}',
  time_window_days INTEGER DEFAULT 30,
  locations TEXT[] DEFAULT '{}',
  work_modes TEXT[] DEFAULT '{}',
  industries TEXT[] DEFAULT '{}',
  domains TEXT[] DEFAULT '{}',
  compensation_min INTEGER,
  compensation_max INTEGER,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Companies
-- ============================================

CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  sectors TEXT[] DEFAULT '{}',
  hq_location TEXT,
  stage TEXT,
  employee_range TEXT,
  ats_type TEXT NOT NULL,
  ats_identifier TEXT,
  career_page_url TEXT,
  logo_url TEXT,
  linkedin_url TEXT,
  glassdoor_url TEXT,
  added_by TEXT DEFAULT 'curated',
  last_scanned_at TIMESTAMPTZ,
  job_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- User Companies (followed companies)
-- ============================================

CREATE TABLE IF NOT EXISTS user_companies (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  followed_at TIMESTAMPTZ DEFAULT NOW(),
  notify_on_new BOOLEAN DEFAULT true,
  PRIMARY KEY (user_id, company_id)
);

-- ============================================
-- Jobs
-- ============================================

CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  work_mode TEXT,
  department TEXT,
  seniority_level TEXT,
  required_skills TEXT[] DEFAULT '{}',
  nice_to_have_skills TEXT[] DEFAULT '{}',
  responsibilities TEXT[] DEFAULT '{}',
  salary_range TEXT,
  external_url TEXT NOT NULL,
  source TEXT,
  posted_at TIMESTAMPTZ,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, external_id)
);

-- ============================================
-- User Jobs (job interactions)
-- ============================================

CREATE TABLE IF NOT EXISTS user_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'new',
  fit_score TEXT,
  fit_reasoning TEXT,
  skill_match JSONB,
  rejection_reason TEXT,
  rejection_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- ============================================
-- Outreach
-- ============================================

CREATE TABLE IF NOT EXISTS outreach (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_job_id UUID REFERENCES user_jobs(id) ON DELETE CASCADE,
  contact_name TEXT,
  contact_email TEXT,
  contact_title TEXT,
  contact_confidence INTEGER,
  email_subject TEXT,
  email_body TEXT,
  email_sent_at TIMESTAMPTZ,
  status TEXT DEFAULT 'draft',
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Resumes
-- ============================================

CREATE TABLE IF NOT EXISTS resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  summary TEXT,
  experience JSONB[] DEFAULT '{}',
  education JSONB[] DEFAULT '{}',
  skills_section JSONB,
  projects JSONB[] DEFAULT '{}',
  certifications TEXT[] DEFAULT '{}',
  public_slug TEXT UNIQUE,
  is_public BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Guest Sessions (temporary, before account creation)
-- ============================================

CREATE TABLE IF NOT EXISTS guest_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id TEXT UNIQUE NOT NULL,
  conversation JSONB[] DEFAULT '{}',
  extracted_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '24 hours'
);

-- ============================================
-- Indexes
-- ============================================

CREATE INDEX IF NOT EXISTS idx_user_jobs_user_id ON user_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_jobs_status ON user_jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_posted_at ON jobs(posted_at);
CREATE INDEX IF NOT EXISTS idx_guest_sessions_session_id ON guest_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_guest_sessions_expires_at ON guest_sessions(expires_at);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE outreach ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can only read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Conversations: Users can only access their own conversations
CREATE POLICY "Users can manage own conversations" ON conversations
  FOR ALL USING (auth.uid() = user_id);

-- Scan Criteria: Users can only manage their own criteria
CREATE POLICY "Users can manage own scan criteria" ON scan_criteria
  FOR ALL USING (auth.uid() = user_id);

-- User Companies: Users can only manage their own followed companies
CREATE POLICY "Users can manage own companies" ON user_companies
  FOR ALL USING (auth.uid() = user_id);

-- User Jobs: Users can only manage their own job interactions
CREATE POLICY "Users can manage own jobs" ON user_jobs
  FOR ALL USING (auth.uid() = user_id);

-- Outreach: Users can only manage their own outreach
CREATE POLICY "Users can manage own outreach" ON outreach
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_jobs
      WHERE user_jobs.id = outreach.user_job_id
      AND user_jobs.user_id = auth.uid()
    )
  );

-- Resumes: Users can only manage their own resume
CREATE POLICY "Users can manage own resume" ON resumes
  FOR ALL USING (auth.uid() = user_id);

-- Companies and Jobs: Public read, authenticated write
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view companies" ON companies
  FOR SELECT USING (true);

CREATE POLICY "Anyone can view jobs" ON jobs
  FOR SELECT USING (true);

-- Guest Sessions: Public access (no auth required)
ALTER TABLE guest_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can manage guest sessions" ON guest_sessions
  FOR ALL USING (true);
