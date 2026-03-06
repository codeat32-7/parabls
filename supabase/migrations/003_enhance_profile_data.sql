-- ============================================
-- Migration 003: Enhance profile & scan_criteria
-- for story-based onboarding
-- ============================================
-- Adds richer data fields captured during the
-- new narrative onboarding conversation.

-- profiles: add narrative and urgency fields
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS narrative_profile TEXT,
  ADD COLUMN IF NOT EXISTS compensation_signals TEXT,
  ADD COLUMN IF NOT EXISTS urgency TEXT;

-- scan_criteria: add expanded search fields
ALTER TABLE scan_criteria
  ADD COLUMN IF NOT EXISTS target_role_synonyms TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS functional_keywords TEXT[] DEFAULT '{}';

-- Comments for clarity
COMMENT ON COLUMN profiles.narrative_profile IS
  '2-3 sentence third-person summary of who this person is professionally and what they want next. Used for AI job matching.';

COMMENT ON COLUMN profiles.compensation_signals IS
  'Plain-text hints about compensation expectations captured during onboarding (e.g. "above 20 LPA").';

COMMENT ON COLUMN profiles.urgency IS
  'How actively they are job hunting: passive | active | urgent';

COMMENT ON COLUMN scan_criteria.target_role_synonyms IS
  'AI-generated adjacent job titles for broader search (e.g. lateral moves and next steps). Expands beyond explicit target_titles.';

COMMENT ON COLUMN scan_criteria.functional_keywords IS
  'Single words that appear in job titles for roles this person could do (e.g. "implementation", "onboarding", "deployment"). Used by the medium pass for title matching.';
