# CLAUDE.md — Project Memory for parabls

> This file is the canonical handoff document for Claude Code sessions.
> Read this first before touching anything. Update it when significant work is done.

---

## Project Identity

- **Name:** parabls (rebranded from parablr/parablr)
- **Repo owner:** inbarajb91-cloud/parabls
- **Supabase project ref:** `vvlwyhqzdexvbpmmexbb`
- **Hosting:** Vercel (auto-deploys from main)
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (Postgres + Auth), Gemini AI
- **Full project plan:** See `SCOUTONE_PLAN.md` for roadmap, architecture, and status

---

## Current Branch (Active Development)

Working branch: `claude/review-project-docs-JcmFI`

Always push to this branch. Never push to main without explicit user approval.

---

## Supabase MCP — CRITICAL

A Supabase MCP server is configured in `.mcp.json`:

```json
{
  "mcpServers": {
    "supabase": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@supabase/mcp-server-supabase@latest",
        "--access-token",
        "${SUPABASE_ACCESS_TOKEN}",
        "--project-ref",
        "vvlwyhqzdexvbpmmexbb"
      ]
    }
  }
}
```

**The MCP tools load at session start.** If Supabase MCP tools (`mcp__supabase__*`) are available in your session, use them to run migrations directly — no need for the SQL editor. If they are NOT available, tell the user to restart Claude Code.

---

## Migration Status — URGENT ACTION NEEDED

Migrations are in `supabase/migrations/`. The following have been **written but NOT yet applied** to the live Supabase database:

| File | What it does | Applied? |
|------|-------------|----------|
| `001_initial_schema.sql` | Core tables | ✅ Applied |
| `002_add_password_set_by_user.sql` | `profiles.password_set_by_user` boolean | ✅ Applied |
| `003_enhance_profile_data.sql` | Adds `narrative_profile`, `compensation_signals`, `urgency` to `profiles`; `target_role_synonyms`, `functional_keywords` to `scan_criteria` | ❌ **NOT applied** |
| `003_pipeline_state.sql` | Creates `pipeline_state` table (one row per user, tracks cheap/medium/expensive pipeline progress) | ❌ **NOT applied** |
| `004_pipeline_last_medium_passed.sql` | Adds `last_medium_passed_job_ids JSONB` column to `pipeline_state` | ❌ **NOT applied** |
| `005_onboarding_flow_logs.sql` | Creates `onboarding_flow_logs` table (debug/audit table for account creation flow; service role only) | ❌ **NOT applied** |
| `006_criteria_summary_cache.sql` | Adds `summary_cache JSONB` column to `scan_criteria` | ❌ **NOT applied** |

**First thing to do in a new session with MCP active:** Run migrations 003 through 006 in order using the Supabase MCP tools.

Run them in this order:
1. `003_enhance_profile_data.sql`
2. `003_pipeline_state.sql`
3. `004_pipeline_last_medium_passed.sql`
4. `005_onboarding_flow_logs.sql`
5. `006_criteria_summary_cache.sql`

---

## What Was Built in This Session

### Story-Based Onboarding (complete)
- Rebuilt onboarding prompt to be story-driven ("build understanding, not collect inputs")
- AI extracts: `narrative_profile`, `compensation_signals`, `urgency`, `target_role_synonyms`, `functional_keywords` during conversation
- Smart merge: new data deep-merges with existing profile (doesn't overwrite)
- New fields are stored in `profiles` and `scan_criteria` (need migrations 003+ applied)

### Password Reset Flow (complete)
- `/reset-password` page detects Supabase recovery tokens in the URL hash and redirects correctly
- `profiles.password_set_by_user` set to `true` after user sets password
- Sign-out prompt: if `password_set_by_user` is false, modal offers "Set password" or "Sign out anyway"
- Login page: "Set your password" dialog sends Supabase reset email

### Responsive UI polish (complete)
- Header/content width, padding, mobile header improvements
- Model dropdown centered, buttons right
- Chat input/chips responsive

### Dark Theme (complete)
- Intelligence-grade dark theme: glassmorphism, radial background, AIPulseAvatar, Quick Action chips
- Reset-password page uses dark theme

### 3-Pass AI Pipeline (coded, DB migration not yet applied)
- **Fully coded** — `lib/pipeline/cheapPass.ts`, `mediumPass.ts`, `orchestrator.ts`, `app/api/pipeline/state/route.ts`
- `cheapPass` — rule-based geo/work-mode filter, no AI
- `mediumPass` — keyword/title similarity scoring with threshold, no AI
- Orchestrator — `run()` and `continuePipeline()` chain all three passes; goal = 10 jobs on Intelligence tab
- `pipeline_state` table: one row per user, tracks run progress; **blocked on migration `003_pipeline_state.sql` + `004` not applied to live DB**

### Onboarding Flow Logs Table (designed, migration not applied)
- `onboarding_flow_logs`: debug/audit table for account creation events
- No public RLS — service role only (backend API routes with admin client)

### Job Discovery & AI Fit Scoring (complete)
- Greenhouse seed data: `data/greenhouse-board-tokens.json` (~30 tokens); `npm run seed:greenhouse` writes to `companies`
- `POST /api/jobs` runs `syncGreenhouseJobs()` — fetches board + jobs from Greenhouse public API, upserts `companies` and `jobs`; Workable uses env list
- `POST /api/jobs/score` runs AI fit analysis (`analyzeFit()` via Gemini) on up to 15 unscored jobs per request; stores `fit_score`, `fit_reasoning`, `skill_match` in `user_jobs`
- Jobs page sorted by fit level: strong_fit → good_fit → stretch → poor_fit → unclassified
- "Scan Jobs" button triggers sync; "Rerun scan" re-scores without re-syncing ATS

### Criteria Summary Cache (complete)
- `scan_criteria.summary_cache` (JSONB) stores last AI-generated narrative summaries (migration `006` pending)
- Cleared on criteria update; regenerated on next `GET /api/criteria`
- Four sections: What you're looking for / Where and how you work / What you're optimizing for / What you want to avoid

### Supabase MCP Configuration (added)
- `.mcp.json` committed to repo (`49f3c82`)
- References `SUPABASE_ACCESS_TOKEN` env var (user sets this in Claude Code settings)
- Project ref: `vvlwyhqzdexvbpmmexbb`
- MCP was configured at the end of this session; tools were not yet active (session was already running when it was added)

---

## Key Architecture Notes

### 3-Pass AI Pipeline (designed, not yet coded)
Jobs go through three passes to balance cost and quality:
- **Cheap pass:** Title + work mode match (regex/keyword, no AI)
- **Medium pass:** LLM quick scan (Gemini Flash Lite) — reject clear mismatches
- **Expensive pass:** Full AI fit analysis (Gemini Pro) — detailed score + reasoning

Pipeline state tracked in `pipeline_state` table.

### Criteria Summaries
- `scan_criteria.summary_cache` stores the last AI-generated narrative summaries
- Cache is cleared (set to `null`) when criteria are updated
- Next `GET /api/criteria` regenerates and re-caches
- Four sections: "What you're looking for", "Where and how you work", "What you're optimizing for", "What you want to avoid"

### Route Protection
- `proxy.ts` (Next.js 16) protects `/jobs`, `/criteria`, `/applications`, `/resume`
- Unauthenticated users redirected to `/`

### Auth Client Pattern
- `lib/supabase/auth.ts` — browser/SSR client (anon key)
- Admin client uses `SUPABASE_SERVICE_ROLE_KEY` — bypasses RLS for server-side ops
- Env var fallback: also checks `SUPABASE_SECRET_KEY` (Vercel integration naming)

---

## Environment Variables

| Variable | Required | Notes |
|----------|----------|-------|
| `GEMINI_API_KEY` | ✅ | Google AI Studio |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Server-only; also checked as `SUPABASE_SECRET_KEY` |
| `SUPABASE_ACCESS_TOKEN` | ✅ for MCP | Set in Claude Code settings (not in .env) |
| `GEMINI_MODEL` | Optional | Default: `gemini-2.5-flash-lite` |
| `NEXT_PUBLIC_APP_URL` | Optional | For links |

---

## Next Steps (Immediate Priority)

1. **Run migrations 003–006** using Supabase MCP tools (first thing in new session with MCP active)
2. **Wire story-based fields** — after migrations applied, `narrative_profile`, `compensation_signals`, `urgency`, `target_role_synonyms`, `functional_keywords` will actually persist to DB columns
3. **3-pass pipeline is coded** — `lib/pipeline/` exists; it just needs DB migrations applied to go live
4. **Resume generation** — auto-generate from profile, PDF export

---

## Common Gotchas

- Two files are both named `003_*` — one is `003_enhance_profile_data.sql` (profile fields) and one is `003_pipeline_state.sql` (pipeline table). Both must be run.
- Locations in `scan_criteria` can be stored as array or object — `GET /api/criteria` normalizes this.
- `SUPABASE_SERVICE_ROLE_KEY` may be named `SUPABASE_SECRET_KEY` on Vercel (the Supabase ↔ Vercel integration uses that name).
- Never push to `main` directly. Always use the `claude/` prefixed branch.
