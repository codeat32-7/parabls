# Supabase Setup Guide

## Step 1: Run Database Migration

1. Go to your Supabase project: https://supabase.com/dashboard/project/vvlwyhqzdexvbpmmexbb
2. Click **SQL Editor** in the left sidebar
3. Click **New query**
4. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
5. Paste into the SQL Editor
6. Click **Run** (or press Cmd+Enter / Ctrl+Enter)

This will create all the tables, indexes, and security policies.

## Step 2: Set Up Environment Variables

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. The Supabase values are already filled in `.env.example`, so `.env.local` should have them too.

3. For Vercel deployment, add these environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` — Your Vercel URL (e.g. `https://your-app.vercel.app`)

4. **Configure Password Reset Redirect URLs:**
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Under **Redirect URLs**, add:
     - Production: `https://your-app.vercel.app/reset-password`
     - Local dev: `http://localhost:3000/reset-password`
   - See [PASSWORD_RESET_SETUP.md](./PASSWORD_RESET_SETUP.md) for detailed instructions

## Step 3: Verify Setup

After running the migration, you should see these tables in Supabase:
- `profiles`
- `conversations`
- `scan_criteria`
- `companies`
- `user_companies`
- `jobs`
- `user_jobs`
- `outreach`
- `resumes`
- `guest_sessions`

## Step 4: Test Authentication

The app will now use Supabase for:
- User authentication (sign up / sign in)
- Profile storage
- Guest session management
- All data persistence

## Troubleshooting

If you see RLS (Row Level Security) errors:
- Make sure you ran the migration completely
- Check that RLS policies were created (they're in the migration file)

If authentication doesn't work:
- Verify environment variables are set correctly
- Check Supabase project settings → API → make sure URL and keys match

If password reset redirects to wrong page:
- See [PASSWORD_RESET_SETUP.md](./PASSWORD_RESET_SETUP.md) for troubleshooting
- Verify redirect URL is whitelisted in Supabase Dashboard → Authentication → URL Configuration
