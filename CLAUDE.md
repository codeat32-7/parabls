# CLAUDE.md — Project Memory for parabls

> Read this first. This is the canonical handoff doc. Update it at the end of every session.

---

## Project Identity

- **Name:** parabls (rebranded from parablr)
- **Repo:** inbarajb91-cloud/parabls
- **Supabase project ref:** `vvlwyhqzdexvbpmmexbb`
- **Hosting:** Vercel (auto-deploys from `main`)
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (Postgres + Auth), Gemini AI

---

## Active Branch

`claude/review-project-docs-JcmFI`

Never push to `main` without explicit user approval.

---

## Supabase MCP

`.mcp.json` is committed. At session start, if `mcp__supabase__*` tools are available — use them to run migrations directly. If not, tell the user to restart Claude Code.

```json
{
  "mcpServers": {
    "supabase": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@supabase/mcp-server-supabase@latest",
               "--access-token", "${SUPABASE_ACCESS_TOKEN}",
               "--project-ref", "vvlwyhqzdexvbpmmexbb"]
    }
  }
}
```

`SUPABASE_ACCESS_TOKEN` is set in Claude Code settings (not in `.env`).

---

## #1 Priority: Run Pending Migrations

Migrations are written but **NOT applied** to live DB. Everything below depends on them.

| File | What it adds | Applied? |
|------|-------------|----------|
| `001_initial_schema.sql` | Core tables | ✅ |
| `002_add_password_set_by_user.sql` | `profiles.password_set_by_user` | ✅ |
| `003_enhance_profile_data.sql` | `narrative_profile`, `compensation_signals`, `urgency` on `profiles`; `target_role_synonyms`, `functional_keywords` on `scan_criteria` | ❌ |
| `003_pipeline_state.sql` | `pipeline_state` table (3-pass pipeline tracking) | ❌ |
| `004_pipeline_last_medium_passed.sql` | `last_medium_passed_job_ids` column on `pipeline_state` | ❌ |
| `005_onboarding_flow_logs.sql` | `onboarding_flow_logs` audit table (service role only) | ❌ |
| `006_criteria_summary_cache.sql` | `summary_cache JSONB` on `scan_criteria` | ❌ |

Run in order: 003_enhance → 003_pipeline → 004 → 005 → 006.

> Note: two files both start with `003_` — both must be run.

---

## What's Built (Complete Code Inventory)

### Pages

| Route | File | Status |
|-------|------|--------|
| `/` | `app/page.tsx` (586 lines) | ✅ Full landing/onboarding chat |
| `/onboarding` | `app/onboarding/page.tsx` | ✅ Story-driven chat; account creation |
| `/login` | `app/login/page.tsx` (380 lines) | ✅ Sign in + "Set password" dialog |
| `/reset-password` | `app/reset-password/page.tsx` (262 lines) | ✅ Detects recovery tokens in URL hash; dark theme |
| `/verify-email` | `app/verify-email/page.tsx` | ✅ Email verification |
| `/auth/callback` | `app/auth/callback/route.ts` | ✅ OAuth/email code exchange |
| `/jobs` | `app/(main)/jobs/page.tsx` (922 lines) | ✅ Job list, fit scores, pipeline state, Scan/Rerun buttons |
| `/criteria` | `app/(main)/criteria/page.tsx` (480 lines) | ✅ Narrative summaries, edit-by-chat per section |
| `/applications` | `app/(main)/applications/page.tsx` (359 lines) | ✅ Job status tracking |
| `/resume` | `app/(main)/resume/page.tsx` (308 lines) | ⚠️ UI built; PDF export not coded |

### API Routes

| Route | Method | What it does |
|-------|--------|-------------|
| `/api/auth/create-account` | POST | Creates user from guest session; temp password; auto-confirms email; creates profile + scan_criteria |
| `/api/auth/check-password-set` | POST | `{ email }` → `{ passwordSet }` |
| `/api/auth/signout` | POST | Sign out |
| `/api/auth/callback` | GET | Supabase email/OAuth verification |
| `/api/profile` | GET/PUT | Fetch/update user profile |
| `/api/criteria` | GET/PUT | Fetch with AI summaries (cached); PUT clears cache |
| `/api/criteria/edit` | POST | Multi-turn natural language criteria editing |
| `/api/jobs` | GET | Paginated jobs with fit scores merged |
| `/api/jobs` | POST | Sync Greenhouse + Workable → run pipeline |
| `/api/jobs/score` | POST | Gemini fit analysis on up to 15 unscored jobs |
| `/api/pipeline/state` | GET | Pipeline counters/status for UI |
| `/api/pipeline/jobs` | GET | Jobs that passed medium pass (`?stage=medium`) |
| `/api/chat` | POST | Onboarding chat (Gemini); extracts all profile fields |
| `/api/applications` | GET/PATCH | List/update job application status |
| `/api/resume` | GET/PUT | Resume data (generation not coded) |
| `/api/guest-session` | POST | Save/get/delete guest session |
| `/api/onboarding/log` | POST | Client-side onboarding event logging |

### lib/ — Core Logic

**AI (`lib/ai/`)**
- `gemini.ts` — GeminiClient; `chat()`, `generateText()`, `analyzeFit()`; supports Flash Lite + Pro; auto-fallback on rate limit
- `prompts.ts` — Story-driven onboarding system prompt
- `summaries.ts` — `generateCriteriaSummaries()` → four narrative sections (lookingFor, whereAndHow, optimizingFor, avoid)

**Database (`lib/db/supabase.ts`)** — ~550+ lines of CRUD:
- Profile: `getProfile()`, `updateProfile()`
- Criteria: `getScanCriteria()`, `updateScanCriteria()`, `getCriteriaSummaryCache()`, `setCriteriaSummaryCache()`
- Jobs: `getJobs()`, `getJobsBatch()`, `getJobsByIds()`, `getIntelligenceJobsBatch()`, `updateUserJob()`
- Companies: `getCompanyById()`, `getCompaniesByAtsType()`, `upsertCompanyByAts()`
- Pipeline: `getPipelineState()`, `upsertPipelineState()`, `resetPipelineState()`
- Guest sessions, conversations, resumes, user jobs

**Supabase clients (`lib/supabase/`)**
- `server.ts` — SSR client (anon key)
- `client.ts` — Browser client
- `admin.ts` — Service role client (bypasses RLS)
- `auth.ts` — Auth helpers
- `middleware.ts` — Session refresh (used by proxy.ts)

**3-Pass Pipeline (`lib/pipeline/`)** — Fully coded, blocked on DB migrations only
- `cheapPass.ts` — Rule-based geo/work-mode filter; no AI; fast
- `mediumPass.ts` — Keyword/title similarity scoring; threshold 0.5; max 70 output
- `orchestrator.ts` — Chains all three passes; `run()` (fresh start), `continuePipeline()` (drain pending queue), `hasUnprocessedWork()`; goal = 10 jobs on Intelligence tab

**ATS Integrations**
- `lib/greenhouse/` — `client.ts`, `sync.ts` (`syncGreenhouseJobs()`), `boards.ts` (reads `data/greenhouse-board-tokens.json`)
- `lib/workable/` — `client.ts`, `sync.ts` (`syncWorkableJobs()`), `boards.ts` (reads env)

**Other**
- `lib/hooks/use-user.ts` — `useUser()` hook
- `lib/utils/password.ts` — `generateSecurePassword()`
- `lib/guest-session.ts` — Pre-auth guest session helpers
- `lib/onboarding-log.ts` — `logOnboardingEvent()` → writes to `onboarding_flow_logs`

### Components

- `components/chat/chat-interface.tsx` — Multi-turn chat UI; model selector; extracts profile JSON
- `components/chat/ai-pulse-avatar.tsx` — Animated glassmorphism AI avatar
- `components/auth/` — Create-account modal, welcome modal, email verification reminder
- `components/layout/header.tsx` — Top nav; user menu; sign out with password-set prompt
- `components/layout/sidebar.tsx` — Route navigation
- `components/ui/` — Full shadcn/ui set (button, input, dialog, badge, tabs, etc.) + error-boundary

### Data & Scripts

- `data/greenhouse-board-tokens.json` — ~30 Greenhouse board tokens (Stripe, Notion, Figma, Discord, Spotify, etc.)
- `scripts/seed-greenhouse-companies.ts` — `npm run seed:greenhouse` → writes tokens to `companies` table

### Config

- `proxy.ts` — Next.js 16 route protection; guards `/jobs`, `/criteria`, `/applications`, `/resume`
- `.mcp.json` — Supabase MCP config
- `vitest.config.ts` — Unit tests for summaries, DB helpers, criteria merge

---

## Database Schema (Full)

### Applied Tables (001 + 002)

**profiles** — `id, email, full_name, current_company, current_role, years_experience, skills[], daily_work, reason_for_change, target_roles[], location_prefs JSONB, work_mode_prefs[], industry_prefs[], risk_appetite, onboarding_complete, password_set_by_user`

**scan_criteria** — `id, user_id, target_titles[], include_keywords[], exclude_keywords[], role_levels[], locations[], work_modes[], industries[], compensation_min, compensation_max, time_window_days`

**companies** — `id, name, slug, ats_type, ats_identifier, career_page_url, sectors[], stage, employee_range, hq_location`

**jobs** — `id, company_id, external_id, title, description, location, work_mode, department, required_skills[], salary_range, external_url, source, posted_at`

**user_jobs** — `id, user_id, job_id, status, fit_score, fit_reasoning, skill_match JSONB`

**conversations, guest_sessions, user_companies, outreach, resumes** — Supporting tables

### Pending Columns/Tables (003–006, not applied)

**profiles** gains: `narrative_profile TEXT`, `compensation_signals TEXT`, `urgency TEXT`

**scan_criteria** gains: `target_role_synonyms TEXT[]`, `functional_keywords TEXT[]`, `summary_cache JSONB`

**pipeline_state** (new table): `user_id UNIQUE, run_id, started_at, last_stage, cheap_processed, cheap_passed, medium_processed, medium_passed, expensive_processed, intelligence_pushed, status, pending_cheap_job_ids JSONB, pending_medium_job_ids JSONB, pending_expensive_job_ids JSONB, last_medium_passed_job_ids JSONB` — RLS: own row only

**onboarding_flow_logs** (new table): `session_id, event_type, message, payload JSONB` — Service role only, no public RLS

---

## Auth & Key Flows

### Account Creation
1. User chats on `/onboarding`; AI extracts: name, email, currentRole, dailyWork, targetRoles, synonyms, keywords, locationPrefs, workModePrefs, urgency, narrativeProfile, compensationSignals
2. `POST /api/auth/create-account` — creates Supabase user (auto-confirm, temp password); creates profile + scan_criteria; logs to onboarding_flow_logs
3. User redirected to `/jobs`

### Password Flow
- `profiles.password_set_by_user` = false on creation
- Sign-out prompt: if false → modal offers "Set password" or "Sign out anyway"
- Login: "Set your password" → sends Supabase reset email → `/reset-password` detects token in URL hash → sets password → sets flag to true

### Route Protection
`proxy.ts` guards `/jobs`, `/criteria`, `/applications`, `/resume` → redirects unauthenticated to `/`; redirects authenticated away from `/` to `/jobs`

---

## Environment Variables

| Variable | Required | Notes |
|----------|----------|-------|
| `GEMINI_API_KEY` | ✅ | Google AI Studio |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Server-only; also checked as `SUPABASE_SECRET_KEY` |
| `SUPABASE_ACCESS_TOKEN` | MCP only | Set in Claude Code settings, not `.env` |
| `GEMINI_MODEL` | Optional | Default: `gemini-2.5-flash-lite` |
| `NEXT_PUBLIC_APP_URL` | Optional | For links in emails |

---

## What's NOT Built Yet

| Feature | Status |
|---------|--------|
| Resume PDF export | UI done; generation not coded |
| Email outreach | Schema exists; drafting/sending not coded |
| Follow companies / notifications | Schema exists; UI/logic not coded |
| Advanced job filters (domain/industry in UI) | Schema exists; UI not wired |
| LinkedIn / Indeed / Lever ATS | Not started |

---

## Next Steps (in order)

1. **Run migrations 003–006** via Supabase MCP (unblocks everything below)
2. **Verify story-based fields persist** — after migration, `narrative_profile`, `compensation_signals`, `urgency`, `target_role_synonyms`, `functional_keywords` will write to DB
3. **Verify pipeline_state writes work** — `run()` and `continuePipeline()` are coded and wired; just need the table to exist
4. **Resume PDF generation** — first uncoded feature; auto-generate from profile, PDF export
5. **Outreach** — email drafting, Gmail OAuth, send + track

---

## Common Gotchas

- Two files named `003_*` — `003_enhance_profile_data.sql` AND `003_pipeline_state.sql` — both must be run
- `locations` in `scan_criteria` can be stored as array or object in DB — `GET /api/criteria` normalizes this
- `SUPABASE_SERVICE_ROLE_KEY` may be named `SUPABASE_SECRET_KEY` on Vercel (Supabase ↔ Vercel integration names it that)
- Never push to `main` — always use `claude/` prefixed branch
