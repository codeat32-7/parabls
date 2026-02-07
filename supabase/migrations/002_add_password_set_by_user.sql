-- Track whether user has set their own password (after initial temp password from create-account)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS password_set_by_user BOOLEAN DEFAULT false;

COMMENT ON COLUMN profiles.password_set_by_user IS 'True after user sets password via reset-password flow; false for new accounts using temp password';
