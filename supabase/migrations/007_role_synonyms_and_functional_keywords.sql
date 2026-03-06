-- ============================================
-- Migration 007: Role synonyms and functional keywords
-- Supports AI-expanded targetRoleSynonyms and functionalKeywords from onboarding.
-- target_titles already stores these (merged at account creation in auth.ts).
-- No schema change needed for those — they go into existing target_titles / include_keywords.
--
-- Also ensures migrations 003–006 are safe to re-run (all IF NOT EXISTS).
-- Run this in Supabase SQL editor if any of 003–006 were not yet applied.
-- ============================================

-- ---- 003: pipeline_state ----
CREATE TABLE IF NOT EXISTS pipeline_state (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  run_id UUID DEFAULT uuid_generate_v4(),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  last_stage TEXT CHECK (last_stage IN ('cheap', 'medium', 'expensive')),
  cheap_processed INTEGER DEFAULT 0,
  cheap_passed INTEGER DEFAULT 0,
  medium_processed INTEGER DEFAULT 0,
  medium_passed INTEGER DEFAULT 0,
  expensive_processed INTEGER DEFAULT 0,
  intelligence_pushed INTEGER DEFAULT 0,
  status TEXT DEFAULT 'idle' CHECK (status IN ('fetching', 'cheap', 'medium', 'expensive', 'idle')),
  pending_cheap_job_ids JSONB DEFAULT '[]',
  pending_medium_job_ids JSONB DEFAULT '[]',
  pending_expensive_job_ids JSONB DEFAULT '[]',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pipeline_state_user_id ON pipeline_state(user_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_state_status ON pipeline_state(status);

ALTER TABLE pipeline_state ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'pipeline_state' AND policyname = 'Users can manage own pipeline state'
  ) THEN
    CREATE POLICY "Users can manage own pipeline state" ON pipeline_state
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- ---- 004: last_medium_passed_job_ids ----
ALTER TABLE pipeline_state
  ADD COLUMN IF NOT EXISTS last_medium_passed_job_ids JSONB DEFAULT '[]';

-- ---- 005: onboarding_flow_logs ----
CREATE TABLE IF NOT EXISTS onboarding_flow_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  message TEXT,
  payload JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_onboarding_flow_logs_session_id ON onboarding_flow_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_flow_logs_created_at ON onboarding_flow_logs(created_at DESC);

ALTER TABLE onboarding_flow_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'onboarding_flow_logs' AND policyname = 'Service role only'
  ) THEN
    CREATE POLICY "Service role only" ON onboarding_flow_logs
      AS RESTRICTIVE
      FOR ALL
      USING (false)
      WITH CHECK (false);
  END IF;
END $$;

-- ---- 006: criteria summary cache ----
ALTER TABLE scan_criteria
  ADD COLUMN IF NOT EXISTS summary_cache JSONB;

COMMENT ON COLUMN scan_criteria.summary_cache IS 'Cached narrative summaries from AI; null when criteria changed and not yet regenerated';
