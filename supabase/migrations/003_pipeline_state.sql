-- ============================================
-- Pipeline state (one row per user, current run)
-- ============================================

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

CREATE POLICY "Users can manage own pipeline state" ON pipeline_state
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
