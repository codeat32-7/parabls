# parabls - Project Plan & Status

**Last Updated:** March 2026
**Version:** 0.5.0
**Status:** MVP in Development — onboarding, auth, story-based criteria, dark theme, job sync, and AI scoring complete; pipeline automation and resume generation next

---

## 📋 Executive Summary

**parabls** is a conversation-first AI job search platform that eliminates traditional forms. Users chat with the parabls AI assistant to build their profile, and the platform automatically finds and scores job opportunities from ATS systems and company career pages.

**Core Value Proposition:** Jobs found for you, not searched by you.

---

## 🎯 Project Overview

### Concept
- **Conversation-first onboarding** — No long forms. Natural chat interface.
- **AI-powered job discovery** — Automatically scans ATS systems (Greenhouse, Lever, Workable) and company career pages.
- **Intelligent fit scoring** — Every job comes with AI analysis explaining why it's a good fit (or not).
- **Application tracking** — Track shortlisted jobs, outreach sent, and rejections with reasons.
- **Living resume** — Auto-generated from conversation, editable, shareable link.

### Target Market
- **Primary:** IT sector professionals (tech + non-tech roles)
- **User Persona:** CMMS Implementation Lead at Facilio (example)
- **Model:** Solo dev building MVP

---

## ✅ What's Been Built (Completed)

### 1. Frontend Architecture
- ✅ **Next.js 16** (App Router) with TypeScript
- ✅ **Tailwind CSS 4** + **shadcn/ui** component library
- ✅ **Responsive design** with modern UI/UX
- ✅ **Intelligence-grade dark theme** — glassmorphism, radial gradient background, AIPulseAvatar, Quick Action chips

### 2. Landing Page & Onboarding
- ✅ **Conversation-based landing page** (`/`)
  - Full-screen dark chat interface with radial gradient background
  - Guest session management (localStorage + Supabase)
  - **Frictionless account creation** — no modal; account created silently when name + email are collected
  - Mandatory data collection (target roles, work description, years of experience) via proactive AI
  - **Model selector** — user can choose **Gemini 2.5 Flash Lite** (default) or **Gemini 3 Pro** from header dropdown
  - **Cost control** — 24-message cap on onboarding; shorter system prompt
  - **Loading screen** — full-screen "Setting up your account..." when redirecting to platform after chat
  - Onboarding progress bar, completion CTA
- ✅ **Story-based onboarding** — AI captures rich signals during natural conversation:
  - `narrative_profile` — 2-3 sentence third-person professional summary
  - `compensation_signals` — plain-text hints (e.g. "above 20 LPA")
  - `urgency` — passive | active | urgent
  - `target_role_synonyms` — adjacent titles for broader search
  - `functional_keywords` — single words for title matching in medium pass
  - Smart merge: new data deep-merges with existing profile (never overwrites)
- ✅ **AI chat integration** (Gemini)
  - Configurable model via header dropdown and `GEMINI_MODEL` env var
  - Proactive prompts: role suggestions, work-description inference, natural data collection
  - Robust JSON parsing (handles markdown code blocks)
  - Friendly error messages (no raw API errors shown)
  - Conversation sanitization on load
  - **Dictate (voice input)** — Mic button in onboarding chat input (Web Speech API)
- ✅ **Guest session persistence**
  - Local storage fallback
  - Remote storage in Supabase `guest_sessions` table
  - Session expiration (24 hours)

### 3. Main Application Pages
- ✅ **Jobs Page** (`/jobs`) — Job Intelligence tab
  - Job listing UI with fit badge and reasoning per job
  - Sorted by fit: strong_fit → good_fit → stretch → poor_fit → unclassified
  - Shortlist/reject actions
  - "Scan Jobs" button triggers Greenhouse/Workable sync
  - "Rerun scan" (no ATS sync) re-scores existing jobs
- ✅ **Criteria Page** (`/criteria`) — Scan Criteria tab
  - Four story blocks (What you're looking for, Where and how you work, What you're optimizing for, What you want to avoid) driven by LLM narrative summaries
  - Quick add: role, location, work mode; edit-by-chat per section (`POST /api/criteria/edit`)
  - Profile merge on load (including locations); locations normalized when stored as array or object
  - `summary_cache` in DB — cleared on criteria update, regenerated on next GET
- ✅ **Applications Page** (`/applications`) — Application Review tab
  - Shortlisted jobs
  - Rejected jobs with reasons
- ✅ **Resume Page** (`/resume`) — Public Profile tab

### 4. Backend & Database
- ✅ **Supabase integration**
  - PostgreSQL database with full schema
  - Row Level Security (RLS) policies
  - Auth integration (email/password)
- ✅ **Database schema** (migrations written; 001–002 applied, 003–006 pending)
  - `001_initial_schema.sql` — Core tables
  - `002_add_password_set_by_user.sql` — `profiles.password_set_by_user` boolean
  - `003_enhance_profile_data.sql` — `narrative_profile`, `compensation_signals`, `urgency` on `profiles`; `target_role_synonyms`, `functional_keywords` on `scan_criteria` (**NOT applied**)
  - `003_pipeline_state.sql` — `pipeline_state` table (3-pass pipeline tracking per user) (**NOT applied**)
  - `004_pipeline_last_medium_passed.sql` — `last_medium_passed_job_ids` column on `pipeline_state` (**NOT applied**)
  - `005_onboarding_flow_logs.sql` — `onboarding_flow_logs` audit table (service role only) (**NOT applied**)
  - `006_criteria_summary_cache.sql` — `summary_cache JSONB` on `scan_criteria` (**NOT applied**)
- ✅ **Tables**
  - `profiles` — User profiles (extends auth.users); `password_set_by_user`, `narrative_profile`, `compensation_signals`, `urgency`
  - `conversations` — Onboarding chat history
  - `scan_criteria` — Job search preferences; `target_role_synonyms`, `functional_keywords`, `summary_cache`
  - `companies` — Company database (`ats_type`, `ats_identifier`)
  - `user_companies` — Followed companies
  - `jobs` — Job listings
  - `user_jobs` — User-job interactions (`fit_score`, `fit_reasoning`, `skill_match`)
  - `outreach` — Email outreach tracking
  - `resumes` — Resume versions
  - `guest_sessions` — Pre-account conversations
  - `pipeline_state` — One row per user, tracks 3-pass pipeline progress (migration pending)
  - `onboarding_flow_logs` — Debug/audit table for account creation (migration pending)
- ✅ **API routes**
  - `/api/chat` — AI conversation endpoint (accepts optional `model` param)
  - `/api/auth/create-account` — Account creation with profile mapping
  - `/api/auth/signout` — Sign out
  - `/api/auth/check-password-set` — POST { email } → { passwordSet }
  - `/api/guest-session` — Guest session CRUD
  - `/api/jobs` — Jobs list; POST triggers Greenhouse/Workable sync
  - `/api/jobs/score` — POST runs AI fit analysis on up to 15 unscored jobs per request
  - `/api/criteria` — Scan criteria GET (with cached summaries) / PUT
  - `/api/criteria/edit` — Multi-turn edit by chat; intent → criteria updates → refreshed summaries
  - `/api/applications` — Applications GET/PATCH
  - `/api/resume` — Resume GET/PUT
  - `/api/profile` — Profile GET/PUT

### 5. AI Integration
- ✅ **Gemini** integration
  - **Model selector in UI:** Gemini 2.5 Flash Lite (default) or Gemini 3 Pro
  - Server default via `GEMINI_MODEL` env var
  - System prompts for onboarding (proactive role suggestions, work inference)
  - JSON response parsing with fallbacks
  - Rate limit handling (429 errors)
- ✅ **AI Fit Scoring** — `POST /api/jobs/score` runs `analyzeFit()` (Gemini) per job; stores `fit_score`, `fit_reasoning`, `skill_match` in `user_jobs`
- ✅ **Criteria summaries** — `lib/ai/summaries.ts`; four narrative sections; GET `/api/criteria` returns `summaries` (cached in DB, regenerated on criteria change)

### 6. Authentication & User Management
- ✅ **Supabase Auth** (email/password)
- ✅ **Frictionless account creation**
  - Account created in background when AI has name + email
  - Auto-generated password; immediate sign-in; redirect to `/jobs`
  - Profile creation from guest session; service role key for RLS bypass
- ✅ **Auth pages**
  - `/login` — Sign in; "Set your password" link + dialog (sends reset email → `/reset-password`)
  - `/verify-email` — Email verification
  - `/reset-password` — Detects Supabase recovery tokens in URL hash; sets password; sets `password_set_by_user = true`; dark theme
- ✅ **Password-set flow**
  - `profiles.password_set_by_user` — false on account create, true after user sets password
  - Sign-out prompt: if user hasn't set password, modal offers "Set password" or "Sign out anyway"
- ✅ **Session management**
  - `proxy.ts` (Next.js 16) protects `/jobs`, `/criteria`, `/applications`, `/resume`
  - Header: sign out (with password-set prompt), profile dropdown

### 7. Job Discovery (Greenhouse + Workable)
- ✅ **Seed companies** — `data/greenhouse-board-tokens.json` (~30 tokens); `npm run seed:greenhouse` writes to `companies` with `ats_type`, `ats_identifier`
- ✅ **Sync jobs from seeded companies** — `POST /api/jobs` runs `syncGreenhouseJobs()`: fetches board + jobs from Greenhouse API, upserts `companies` and `jobs`; Workable uses env list
- ✅ **Match and rank / Classify** — `POST /api/jobs/score` runs AI fit analysis on unscored jobs

### 8. Supabase MCP
- ✅ `.mcp.json` committed (project ref: `vvlwyhqzdexvbpmmexbb`; references `SUPABASE_ACCESS_TOKEN` env var set in Claude Code settings)

### 9. Quality
- ✅ Vitest tests (criteria merge, summary fallbacks)
- ✅ ESLint clean
- ✅ Next.js 16 proxy (no deprecated middleware)

---

## 🚧 Current Status

### Working Features
1. ✅ Landing page — dark theme, AI chat, gradient background, model selector, dictate
2. ✅ Frictionless onboarding — silent account creation, story-based data capture, 24-message cap
3. ✅ Guest session — local + Supabase persistence; cleanup on account creation
4. ✅ Auth — login, reset-password (with recovery token handling); password-set flow; proxy-protected routes
5. ✅ Jobs page — Greenhouse/Workable sync, AI fit scoring, sorted by fit badge and reasoning
6. ✅ Criteria page — story blocks, narrative summaries (cached), edit-by-chat, quick add
7. ✅ Applications page — shortlist, reject with reasons
8. ✅ Profile & sign out — header dropdown, prompt to set password

### Pending (code written, DB migrations not yet applied)
- ❌ `narrative_profile`, `compensation_signals`, `urgency` columns (migration `003_enhance_profile_data.sql`)
- ❌ `target_role_synonyms`, `functional_keywords` columns (same migration)
- ❌ `pipeline_state` table and all pipeline tracking (migrations `003_pipeline_state.sql`, `004_pipeline_last_medium_passed.sql`)
- ❌ `onboarding_flow_logs` table (migration `005_onboarding_flow_logs.sql`)
- ❌ `summary_cache` column on `scan_criteria` (migration `006_criteria_summary_cache.sql`)

### Known Issues Fixed
- ✅ JSON showing in chat UI
- ✅ Rate limit errors showing raw JSON
- ✅ Account creation failing (service role key; `SUPABASE_SECRET_KEY` fallback for Vercel)
- ✅ Prerender errors on `/login` and `/` (Suspense + `force-dynamic`)
- ✅ Stuck "Setting up your account..." overlay
- ✅ Locations not merging from profile
- ✅ User logs out before setting password
- ✅ Password reset redirect (recovery token detection in URL hash)
- ✅ White button visibility on dark background

---

## 🔍 Job Discovery Approach

**Primary: seed companies first**
- Seed `companies` table with ATS identifiers (Greenhouse board token, Workable account name, Lever site id)
- Sync jobs from those companies via their public ATS APIs
- Match and rank jobs by user profile/criteria via AI fit scoring

**Optional later: search-based discovery**
- Session-scoped via search API (URLs only): get links → detect ATS → fetch jobs for that user only; do not persist to central DB. See RESEARCH.md.

---

## 📋 What's Left to Build (Roadmap)

### Immediate (Next Session)
- [ ] **Run migrations 003–006** using Supabase MCP tools (pending DB apply)
- [ ] **Wire story-based onboarding fields** — `narrative_profile`, `compensation_signals`, `urgency`, `target_role_synonyms`, `functional_keywords` to actual DB columns (after migrations applied)

### Phase 3: 3-Pass AI Pipeline (coded, blocked on DB migrations)
All pipeline code is written and ready. Blocked only on `pipeline_state` table not yet applied to live DB.

Files:
- `lib/pipeline/cheapPass.ts` — geo/work-mode rule filter (no AI)
- `lib/pipeline/mediumPass.ts` — keyword/title similarity scoring with threshold
- `lib/pipeline/orchestrator.ts` — chains all three passes; `run()` (fresh) and `continuePipeline()` (resume); goal = 10 jobs on Intelligence tab
- `app/api/pipeline/state/route.ts` — GET pipeline counters/status for funnel UI

- [x] cheapPass, mediumPass, orchestrator coded
- [x] `pipeline_state` DB schema designed (migration written)
- [ ] **Apply migrations 003_pipeline_state.sql + 004** to unblock (one step needed)

### Phase 4: Application Tracking Enhancements
- [ ] Notes per job
- [ ] Status workflow refinement
- [ ] Outreach — contact discovery, email draft (AI), Gmail OAuth, send + track

### Phase 5: Resume & Profile
- [ ] Resume generation — auto-generate from profile, PDF export
- [ ] Shareable public profile link (`/resume/[slug]`)

### Phase 6: Advanced Features
- [ ] Notifications (new matching jobs, followed companies)
- [ ] Analytics dashboard (funnel, fit score distribution)
- [ ] Company insights (hiring trends, salary hints)
- [ ] "Preferable companies" tab on Criteria — user tags or adds preferred companies as extra match signal

### Later: Onboarding & UX
- [ ] Adaptive onboarding — AI decides "enough for now"; if terse/slow, allow early push with minimal data
- [ ] Streaming replies for lower perceived latency
- [ ] More explicit criteria controls based on feedback

---

## 🏗️ Technical Architecture

### Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4, shadcn/ui components
- **AI:** Google Gemini 2.5 Flash Lite (optional Gemini 3 Pro)
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (email/password); `proxy.ts` for route protection
- **Hosting:** Vercel
- **Testing:** Vitest (criteria merge, summary fallbacks)
- **MCP:** Supabase MCP server (`.mcp.json`; `SUPABASE_ACCESS_TOKEN` env)

### Key Libraries
- @supabase/ssr: ^0.8.0
- @supabase/supabase-js: ^2.94.1
- next: 16.1.6
- react: 19.2.3
- tailwindcss: ^4
- radix-ui: ^1.4.3

### Project Structure
```
parabls/
├── app/
│   ├── (main)/          # Main app (auth required; proxy)
│   │   ├── jobs/
│   │   ├── criteria/
│   │   ├── applications/
│   │   └── resume/
│   ├── api/             # API routes
│   │   ├── chat/
│   │   ├── auth/create-account/, signout/, check-password-set/
│   │   ├── criteria/, criteria/edit/
│   │   ├── guest-session/
│   │   ├── jobs/, jobs/score/
│   │   ├── applications/, resume/, profile/
│   │   └── ...
│   ├── login/, verify-email/, reset-password/
│   └── page.tsx         # Landing (conversation + dark theme)
├── components/
│   ├── auth/
│   ├── chat/
│   ├── layout/
│   └── ui/              # shadcn components
├── lib/
│   ├── ai/              # Gemini client, summaries, analyzeFit
│   ├── db/              # Supabase helpers
│   ├── pipeline/        # cheapPass.ts, mediumPass.ts, orchestrator.ts
│   ├── supabase/        # Auth & admin clients
│   └── guest-session.ts
├── data/
│   └── greenhouse-board-tokens.json
├── scripts/             # Seed scripts (seed:greenhouse)
├── types/               # TypeScript types
├── proxy.ts             # Route protection (Next.js 16)
├── .mcp.json            # Supabase MCP server config
└── supabase/
    └── migrations/      # 001–006 (001+002 applied; 003–006 pending)
```

### Environment Variables

**Required:**
| Variable | Notes |
|----------|-------|
| `GEMINI_API_KEY` | Google AI Studio |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only; also checked as `SUPABASE_SECRET_KEY` |

**Optional:**
| Variable | Notes |
|----------|-------|
| `GEMINI_MODEL` | Default: `gemini-2.5-flash-lite` |
| `NEXT_PUBLIC_APP_URL` | For links |
| `SUPABASE_ACCESS_TOKEN` | Required for MCP — set in Claude Code settings, not in `.env` |

---

## 🚀 Deployment

### Vercel Setup
1. Connect GitHub repo (`inbarajb91-cloud/parabls`)
2. Install Supabase integration (auto-syncs env vars)
3. Add `GEMINI_API_KEY` manually
4. Deploy — auto-deploys on push to `main`

### Supabase Setup
1. **Run pending migrations** (003–006) via Supabase MCP tools or SQL editor
2. **Redirect URL for password reset:** Authentication → URL Configuration → add `https://your-app.vercel.app/login?redirect=/reset-password`
3. Verify RLS policies are enabled

---

## 📊 Database Schema Overview

### Applied Tables (001 + 002)
- `profiles` — User profiles; `password_set_by_user`
- `conversations` — Onboarding chat history
- `scan_criteria` — Job search preferences
- `companies` — Company database (`ats_type`, `ats_identifier`)
- `user_companies` — Followed companies
- `jobs` — Job listings
- `user_jobs` — User-job interactions (`fit_score`, `fit_reasoning`, `skill_match`)
- `outreach` — Email outreach tracking
- `resumes` — Resume versions
- `guest_sessions` — Pre-account conversations

### Pending Tables/Columns (003–006 not yet applied)
- `profiles.narrative_profile`, `.compensation_signals`, `.urgency`
- `scan_criteria.target_role_synonyms`, `.functional_keywords`, `.summary_cache`
- `pipeline_state` — One row per user; tracks cheap/medium/expensive pass progress
- `onboarding_flow_logs` — Audit table for account creation events; service role only

---

## 🐛 Known Issues & Technical Debt

### Current Limitations
- Migrations 003–006 written but not applied to live DB — features depending on new columns will fail silently until applied
- No email sending — outreach tracking only (no Gmail OAuth)
- No resume PDF export
- No 3-pass pipeline wired up (table designed, code not yet written)

### Technical Debt
- [ ] Add error boundaries for better error handling
- [ ] Add loading states for all async operations
- [ ] Add E2E tests for user flows
- [ ] Optimize bundle size (code splitting)
- [ ] Add analytics (Vercel Analytics or similar)

---

**Document Version:** 1.3
**Last Updated:** March 2026
**Maintained By:** Inbaraj B
