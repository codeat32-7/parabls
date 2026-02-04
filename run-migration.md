# Quick Migration Guide

## Run This SQL in Supabase

1. **Open Supabase Dashboard:**
   - Go to: https://supabase.com/dashboard/project/vvlwyhqzdexvbpmmexbb
   - Click **SQL Editor** in left sidebar
   - Click **New query**

2. **Copy & Paste:**
   - Open `supabase/migrations/001_initial_schema.sql` in your editor
   - Copy **entire file** (all 274 lines)
   - Paste into Supabase SQL Editor

3. **Run:**
   - Click **Run** button (or press Cmd+Enter / Ctrl+Enter)
   - Wait for "Success" message

4. **Verify:**
   - Click **Table Editor** in left sidebar
   - You should see these tables:
     - profiles
     - conversations
     - scan_criteria
     - companies
     - user_companies
     - jobs
     - user_jobs
     - outreach
     - resumes
     - guest_sessions

## Done!

After migration runs successfully, your Supabase is ready. The app will now use real database instead of in-memory storage.
