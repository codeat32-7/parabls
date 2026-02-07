# Scripts

## Seeding Greenhouse companies

Seed the `companies` table with Greenhouse board tokens so job sync uses the DB as the source of which boards to scan.

1. **Env:** In project root `.env.local`, set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`)

2. **Seed data:** Edit `data/greenhouse-board-tokens.json` — it's an array of board tokens (slugs from `https://boards.greenhouse.io/{token}/jobs`). The repo includes a starter list of ~30 tokens; you can expand to 50–100 by adding more tokens (one per company career page).

3. **Run:** From project root:
   ```bash
   npm install
   npm run seed:greenhouse
   ```
   The script inserts rows with `ats_type = 'greenhouse'` and `ats_identifier = token`; it skips tokens that already exist. After seeding, **Scan Jobs** (POST `/api/jobs`) will use these companies and fetch jobs from Greenhouse; company names are filled from the Greenhouse API on first sync.

---

## Why Cursor / the agent doesn't have access

- **Your Supabase project** is in your account. The agent runs in an isolated environment and doesn't have your Supabase credentials (e.g. `.env.local` is gitignored and not in the repo).
- **Supabase Dashboard** (Auth redirect URLs, etc.) is a web UI. The agent can't log in as you or change dashboard settings.

So the agent can't run the migration or set the redirect URL for you remotely.

## How you can "give access" (for the migration only)

1. **Get your DB connection string**  
   Supabase Dashboard → your project → **Project Settings** → **Database** → **Connection string** → **URI**.  
   Use the **Transaction** pooler URI (port `6543`) or the direct URI (port `5432`).

2. **Put it in env** (never commit it)  
   In your project root, in `.env.local`, add:
   ```bash
   DATABASE_URL="postgresql://postgres.[ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres"
   ```
   Replace with your real URI from step 1.

3. **Install deps and run the script** (from your machine, where `.env.local` exists):
   ```bash
   npm install pg dotenv --save-dev
   node scripts/run-migration-002.js
   ```

Then the migration runs against your DB using the credentials only you have.

**Redirect URL:** There's no API for "add redirect URL" — you add it once in Supabase Dashboard → **Authentication** → **URL Configuration** → **Redirect URLs** (e.g. `https://parablr.vercel.app/login?redirect=/reset-password`).
