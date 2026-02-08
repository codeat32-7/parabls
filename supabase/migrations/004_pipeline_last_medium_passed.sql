-- Snapshot of job IDs that passed medium (for on-demand "View medium-passed jobs")
ALTER TABLE pipeline_state
  ADD COLUMN IF NOT EXISTS last_medium_passed_job_ids JSONB DEFAULT '[]';
