-- Cache for criteria narrative summaries (lookingFor, whereAndHow, optimizingFor, avoid).
-- Filled by generateCriteriaSummaries; cleared when criteria are updated so next GET regenerates.

ALTER TABLE scan_criteria
  ADD COLUMN IF NOT EXISTS summary_cache JSONB;

COMMENT ON COLUMN scan_criteria.summary_cache IS 'Cached narrative summaries from AI; null when criteria changed and not yet regenerated';
