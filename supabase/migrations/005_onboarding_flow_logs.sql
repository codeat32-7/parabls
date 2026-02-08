-- ============================================
-- Onboarding flow logs (debug account creation)
-- ============================================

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

-- Server (and log API) write via service role; no RLS for anonymous read needed.
-- Restrict writes to backend only by not exposing a public insert.
ALTER TABLE onboarding_flow_logs ENABLE ROW LEVEL SECURITY;

-- No policy: only service role can insert/select (used from API routes with admin client).
CREATE POLICY "Service role only" ON onboarding_flow_logs
  AS RESTRICTIVE
  FOR ALL
  USING (false)
  WITH CHECK (false);
