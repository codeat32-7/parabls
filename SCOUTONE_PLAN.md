# parablr - Project Plan & Status

**Last Updated:** February 2026  
**Version:** 0.4.0  
**Status:** MVP in Development — onboarding, auth, story-based criteria, and password-set flow complete; job discovery next

---

## 📋 Executive Summary

**parablr** is a conversation-first AI job search platform that eliminates traditional forms. Users chat with the parablr AI assistant to build their profile, and the platform automatically finds and scores job opportunities from ATS systems and company career pages.

**Core Value Proposition:** Jobs found for you, not searched by you.

---

## 🎯 Project Overview

### Concept
- **Conversation-first onboarding** — No long forms. Natural chat interface.
- **AI-powered job discovery** — Automatically scans ATS systems (Greenhouse, Lever) and company career pages.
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
- ✅ **Next.js 14** (App Router) with TypeScript
- ✅ **Tailwind CSS** + **shadcn/ui** component library
- ✅ **Responsive design** with modern UI/UX
- ✅ **Sidebar navigation** with 4 main sections

### 2. Landing Page & Onboarding
- ✅ **Conversation-based landing page** (`/`)
  - Full-screen chat interface with custom background image
  - Guest session management (localStorage + Supabase)
  - **Frictionless account creation** — no modal; account created silently when basic data is collected; user continues conversation
  - Mandatory data collection (target roles, work description, years of experience) via proactive AI
  - **Model selector** — user can choose **Gemini 2.5 Flash Lite** or **Gemini 3 Pro** from header dropdown
  - **Cost control** — 24-message cap on onboarding; shorter system prompt
  - **Loading screen** — full-screen "Setting up your account..." when redirecting to platform after chat
  - "Start new conversation" and "Sign In" in header
- ✅ **AI chat integration** (Gemini)
  - Configurable model (default: Gemini 2.5 Flash Lite; optional Gemini 3 Pro)
  - Proactive prompts: role suggestions, work-description inference, natural data collection
  - Robust JSON parsing (handles markdown code blocks)
  - Friendly error messages (no raw API errors shown)
  - Conversation sanitization on load
  - **Dictate (voice input)** — Mic button in onboarding chat input (Web Speech API); transcript appended to input; support check, cleanup on unmount
- ✅ **Guest session persistence**
  - Local storage fallback
  - Remote storage in Supabase `guest_sessions` table
  - Session expiration (24 hours)

### 3. Main Application Pages
- ✅ **Jobs Page** (`/jobs`) — Job Intelligence tab
  - Job listing UI
  - Fit score display
  - Shortlist/reject actions
- ✅ **Criteria Page** (`/criteria`) — Scan Criteria tab
  - Four story blocks (What you're looking for, Where and how you work, What you're optimizing for, What you want to avoid) driven by LLM summaries
  - Quick add: role, location, work mode; edit-by-chat per section (`POST /api/criteria/edit`)
  - Profile merge on load (including locations); locations normalized when stored as array or object
- ✅ **Applications Page** (`/applications`) — Application Review tab
  - Shortlisted jobs
  - Outreach tracking
  - Rejected jobs with reasons
- ✅ **Resume Page** (`/resume`) — Public Profile tab
  - Auto-generated resume
  - Editable fields
  - Shareable link (planned)

### 4. Backend & Database
- ✅ **Supabase integration**
  - PostgreSQL database with full schema
  - Row Level Security (RLS) policies
  - Auth integration (email/password)
- ✅ **Database schema**
  - `supabase/migrations/001_initial_schema.sql` — Core tables
  - `supabase/migrations/002_add_password_set_by_user.sql` — `profiles.password_set_by_user` (boolean, default false)
  - `profiles` — User profiles (extends auth.users); includes `password_set_by_user`
  - `conversations` — Onboarding chat history
  - `scan_criteria` — Job search preferences
  - `companies` — Company database
  - `user_companies` — Followed companies
  - `jobs` — Job listings
  - `user_jobs` — User-job interactions
  - `outreach` — Email outreach tracking
  - `resumes` — Resume versions
  - `guest_sessions` — Pre-account conversations
- ✅ **API routes**
  - `/api/chat` — AI conversation endpoint (accepts optional `model` for Gemini 2.5 Flash Lite / Gemini 3 Pro)
  - `/api/auth/create-account` — Account creation with profile mapping (auto-generated password; immediate sign-in)
  - `/api/auth/signout` — Sign out
  - `/api/auth/check-password-set` — POST { email } → { passwordSet }; used for tailored "Set your password" message on login
  - `/api/guest-session` — Guest session CRUD
  - `/api/jobs` — Jobs list with user interaction status
  - `/api/criteria` — Scan criteria GET (with summaries) / PUT
  - `/api/criteria/edit` — Multi-turn edit by chat; intent → criteria updates → refreshed summaries
  - `/api/applications` — Applications GET/PATCH
  - `/api/resume` — Resume GET/PUT
  - `/api/profile` — Profile GET/PUT

### 5. AI Integration
- ✅ **Gemini** integration
  - **Model selector in UI:** Gemini 2.5 Flash Lite (default) or Gemini 3 Pro (`gemini-3-pro-preview`)
  - Server default via `GEMINI_MODEL` env var
  - System prompts for onboarding (proactive role suggestions, work inference)
  - JSON response parsing with fallbacks; `suggestions` for target roles / daily work
  - Rate limit handling (429 errors)

### 6. Authentication & User Management
- ✅ **Supabase Auth** (email/password)
- ✅ **Frictionless account creation**
  - No modal; account created in background when the assistant has name, email, company, role
  - Auto-generated password; immediate sign-in; redirect to `/jobs` when mandatory search data is collected
  - Profile creation from guest session; service role key for RLS bypass
- ✅ **Auth pages**
  - `/login` — Sign in (email pre-fill from URL); "Set your password" link + dialog (sends reset email; redirect to `/reset-password` after click)
  - `/verify-email` — Email verification (redirect to `/reset-password` on success)
  - `/reset-password` — Set password after verification; sets `password_set_by_user` on success
- ✅ **Email verification flow**
  - Optional at first; reminder after 24h (skippable) and 72h (mandatory)
  - After verification, user directed to set own password
- ✅ **Password-set flow**
  - `profiles.password_set_by_user` — false on account create, true after user sets password on reset-password page
  - Sign-out prompt: if user hasn't set password, modal offers "Set password" (→ `/reset-password`) or "Sign out anyway"
  - Login: "Set your password" opens dialog; sends Supabase reset email; optional check-password-set API for tailored message
  - Redirect URL in Supabase Auth must include `/login?redirect=/reset-password` for production
- ✅ **Session management**
  - Proxy (`proxy.ts`, Next.js 16) protects `/jobs`, `/criteria`, `/applications`, `/resume`; redirects unauthenticated users to `/`
  - Header: sign out (with password-set prompt when needed), profile dropdown; profile loaded from `/api/profile`
  - Guest session cleanup on account creation

### 7. Error Handling & Polish
- ✅ **Robust error handling**
  - Friendly error messages (no raw API JSON)
  - Environment variable validation (e.g. `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`)
  - Clear error messages for missing config
- ✅ **Conversation sanitization**
  - Removes raw JSON/errors from restored conversations
  - Ensures clean UI on page load
- ✅ **Scroll-to-bottom** in chat interface
- ✅ **Landing UI**
  - Custom background image (`/background.png`) on home page
  - Input bar: rounded top edges on white background; subtle border

### 8. Deployment
- ✅ **Vercel deployment** configured
- ✅ **GitHub integration** (e.g. `inbarajb91-cloud/parablr`)
- ✅ **Environment variables** documented
- ✅ **Supabase ↔ Vercel integration** (auto-sync env vars)

---

## 🚧 Current Status

### Working Features
1. ✅ **Landing page** — AI chat, custom background, model selector (Gemini 2.5 Flash Lite / Gemini 3 Pro), rounded input bar, **dictate (voice input)** in chat input
2. ✅ **Frictionless onboarding** — Silent account creation, mandatory data collection, 24-message cap, redirect loading screen
3. ✅ **Guest session** — Local + Supabase persistence; cleanup on account creation
4. ✅ **Auth** — Login, verify-email, reset-password; email verification reminders (24h/72h); **password-set flow** (flag, sign-out prompt, "Set your password" on login); proxy-protected routes
5. ✅ **Main app pages** — Jobs, Criteria, Applications, Resume wired to real Supabase via API; **Criteria** has story blocks, summaries, edit-by-chat, quick add (role/location/work mode)
6. ✅ **Profile & sign out** — Header dropdown, `/api/profile`, `/api/auth/signout`; prompt to set password before sign-out when needed
7. ✅ **Database** — Schema migrated (001 + 002); RLS; service role for server-side ops
8. ✅ **Quality** — Vitest tests (criteria merge, summary fallbacks); ESLint clean; Next.js 16 proxy (no deprecated middleware)

### Known Issues Fixed
- ✅ JSON showing in chat UI → Fixed (parse from code blocks)
- ✅ Rate limit errors showing raw JSON → Fixed (friendly messages)
- ✅ Account creation failing → Fixed (service role key; `SUPABASE_SECRET_KEY` fallback for Vercel)
- ✅ Prerender errors on `/login` → Fixed (Suspense + `force-dynamic`)
- ✅ Verify-email TypeScript (`getSession` vs `getUser`) → Fixed
- ✅ Stuck "Setting up your account..." overlay → Fixed (clear when `?redirect=` and not signed in; error banner on failure)
- ✅ Home page prerender error on `/` → Fixed (Suspense boundary for `useSearchParams`)
- ✅ Browser "local network" prompt on Vercel → Fixed (removed fetch-to-localhost debug calls)
- ✅ Onboarding: final message and currentCompany → Fixed (prompt: require currentCompany, final message says "Creating your account and taking you to your dashboard now")
- ✅ **Locations not merging** → Fixed (GET criteria: locations in needsMerge/profileHasAny; profile read normalizes `location_prefs` when stored as raw array)
- ✅ **User logs out before setting password** → Fixed (password-set flow: flag, sign-out prompt, "Set your password" on login with reset email)

---

## 📋 Story-Based Criteria & Onboarding (Done)

**North Star:** "We are not collecting inputs. We are building understanding."

### Implemented
- ✅ **Summary generator** — `lib/ai/summaries.ts`; guardrailed LLM; four narrative sections; GET `/api/criteria` returns `summaries`.
- ✅ **Criteria page story blocks** — Four sections (What you're looking for, Where and how you work, What you're optimizing for, What you want to avoid); minimal controls (add role, location, work mode); quick add saves and refreshes summaries.
- ✅ **Edit-by-chat** — `POST /api/criteria/edit` (section + messages); multi-turn; intent → criteria updates → refreshed summaries; Edit button per section opens chat UI.
- ✅ **Optional signals** — Compensation and riskAppetite in summary; "optimizing for" / "avoid" sections; locations merged from profile and normalized (array or object in DB).

---

## 🔍 Job Discovery Approach (Revised)

**Primary: seed companies first**
- We **seed the company list** first: a curated set of companies, each with ATS identifiers (e.g. Greenhouse board token, Workable account name, Lever site id). Companies are stored in `companies` with `ats_type` and `ats_identifier`.
- We **scan jobs from those companies** using their public ATS APIs (Greenhouse, Workable, Lever). No search API or Google Jobs scraping required for the main flow—fully compliant with [RESEARCH.md](./RESEARCH.md).
- **Flow:** Seed companies (ATS type + identifier) → Sync jobs from each company’s ATS board → Jobs linked to `company_id` → Match and rank jobs by user profile/criteria.
- Company name and career page URL can be filled or updated from the ATS when we sync.

**Optional later: search-based discovery**
- Add **session-scoped** discovery via a search API (URLs only): get links → detect ATS from URL → fetch jobs for that user only; do not persist those jobs into the central DB. See RESEARCH.md.

**Optional later: company-based curation**
- **"Preferable companies"** (e.g. tab on Criteria page): user can tag preferred companies from the seeded set, or add a company (name/URL) with verification. Use as an extra filter/signal (boost or filter) on top of criteria matching.

---

## 📋 What's Left to Build (Roadmap)

### Phase 0: Story-Based Criteria & Onboarding ✅
- [x] **Summary generator** — LLM summaries from criteria + profile; guardrails; four sections.
- [x] **Criteria page redesign** — Four story blocks + minimal controls (role, location, work mode).
- [x] **Edit-by-chat** — Multi-turn edit endpoint; intent → criteria updates → refreshed summaries.
- [x] **Optional signals** — Compensation, riskAppetite in summaries; locations merge + normalize.

### Phase 1: Job Discovery — Seed Companies First (Next)

**Legal & compliance:** See **[RESEARCH.md](./RESEARCH.md)**. With seed-companies-first we use only **direct ATS board sync** (Greenhouse, Workable, Lever public APIs)—no search API or Google Jobs scraping required for the main flow.

- [x] **Seed companies (Greenhouse)**
  - Seed data: `data/greenhouse-board-tokens.json` (starter list ~30 tokens). Seed script: `npm run seed:greenhouse` (writes to `companies` with `ats_type`, `ats_identifier`). Sync reads board list from DB first via `getCompaniesByAtsType('greenhouse')`; falls back to `boards.ts` / env if no seeded companies.
- [x] **Scan jobs from seeded companies (Greenhouse)**
  - POST `/api/jobs` runs `syncGreenhouseJobs()`: gets tokens from DB (or fallback), fetches board + jobs from Greenhouse API, upserts `companies` and `jobs`. Jobs page "Scan Jobs" button triggers this. Workable still uses env list.
- [x] **Match and rank / Classify**
  - **Classify jobs:** POST `/api/jobs/score` runs AI fit analysis (Gemini) for the current user on jobs that don't have a score yet (up to 15 per request). Stores `fit_score`, `fit_reasoning`, `skill_match` in `user_jobs`. Jobs page has "Classify jobs" button.
  - Jobs list sorted by fit: strong_fit → good_fit → stretch → poor_fit → unclassified. Fit badge and reasoning shown per job.
- [ ] **(Optional later)** Search-based URL discovery for session-scoped results only (per RESEARCH.md); do not persist search-derived jobs to DB.

### Phase 2: AI Fit Scoring
- [x] **Fit Analysis**
  - AI analysis per job (using Gemini) via "Classify jobs"; score `strong_fit` | `good_fit` | `stretch` | `poor_fit`; reasoning and skill match stored and displayed.
- [ ] **Job Recommendations (optional enhancements)**
  - Filter by fit level (e.g. "Strong fit only")
  - Further highlight why each job matches

### Phase 3: Application Tracking
- [x] **Shortlist / reject** — Implemented (PATCH `/api/applications`; Jobs page actions)
- [ ] **Notes per job** — Add notes field and UI
- [ ] **Status tracking** — Refine status workflow
- [ ] **Outreach**
  - Contact discovery (email finding)
  - Email draft generation (AI)
  - Gmail OAuth integration
  - Send emails from user's Gmail
  - Track sent/replied/opened

### Phase 4: Resume & Profile
- [ ] **Resume Generation**
  - Auto-generate from profile data
  - Editable sections
  - Export as PDF
- [ ] **Public Profile**
  - Shareable link (`/resume/[slug]`)
  - Public visibility toggle
  - Analytics (views, downloads)

### Phase 5: Advanced Features
- [ ] **Notifications**
  - New jobs matching criteria
  - Followed companies posting jobs
  - Email/SMS notifications
- [ ] **Analytics Dashboard**
  - Application funnel
  - Response rates
  - Fit score distribution
- [ ] **Company Insights**
  - Company hiring trends
  - Role availability by sector
  - Salary insights (if available)

### Later: Company-Based Curation (Optional)
- [ ] **"Preferable companies" (e.g. tab on Criteria page)**
  - User can **tag** companies they prefer from the seeded set (or from jobs they’ve seen)
  - User can **add** a company (e.g. by name or URL); we **verify** (domain/URL or public data) before adding
  - Use preferred companies as an extra filter/signal in job matching (boost or filter)

### Later: Onboarding & UX refinements
- [ ] **Adaptive onboarding and scan-time questions**
  - Let the AI decide “enough for now”: if the user is terse (one-word answers) or slow/minimal, allow early push to platform with just name, email, company, role (new `suggestEarlyAccess`-style flag from AI).
  - When the user tries to run a job scan, if criteria are missing, show a short “quick questions” step (target roles, daily work, years), save to `scan_criteria`, then run the scan—instead of blocking everything in onboarding.
- [ ] **Onboarding chat latency**
  - Currently using Gemini 2.5 Flash Lite and a 768-token cap for faster replies. For better perceived latency: add streaming so the user sees the reply as it's generated, or surface a typing indicator while waiting.
- [ ] **Criteria: optional enhancements**
  - After story-based v1: consider more explicit controls or richer edit flows based on feedback.

---

## 🏗️ Technical Architecture

### Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4, shadcn/ui components
- **AI:** Google Gemini 2.5 Flash Lite (optional Gemini 3 Pro)
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (email/password); proxy (`proxy.ts`) for route protection
- **Hosting:** Vercel
- **Testing:** Vitest (criteria merge, summary fallbacks)
- **Version Control:** GitHub

### Key Libraries
- @supabase/ssr: ^0.8.0
- @supabase/supabase-js: ^2.94.1
- next: 16.1.6
- react: 19.2.3
- tailwindcss: ^4
- radix-ui: ^1.4.3

### Project Structure
```
parablr/
├── app/
│   ├── (main)/          # Main app (auth required; proxy)
│   │   ├── jobs/
│   │   ├── criteria/
│   │   ├── applications/
│   │   └── resume/
│   ├── api/             # API routes
│   │   ├── chat/        # + optional model (Gemini 2.5 / 3 Pro)
│   │   ├── auth/create-account/, signout/, check-password-set/
│   │   ├── criteria/, criteria/edit/
│   │   ├── guest-session/
│   │   ├── jobs/, applications/, resume/, profile/
│   │   └── ...
│   ├── login/, verify-email/, reset-password/
│   └── page.tsx         # Landing (conversation + background)
├── components/
│   ├── auth/
│   ├── chat/
│   ├── layout/
│   └── ui/              # shadcn components
├── lib/
│   ├── ai/              # Gemini client, summaries
│   ├── db/              # Supabase helpers
│   ├── supabase/        # Auth & admin clients
│   └── guest-session.ts
├── scripts/             # One-off scripts (e.g. run-migration-002.js)
├── types/               # TypeScript types
├── proxy.ts             # Route protection (Next.js 16; replaces middleware)
└── supabase/
    └── migrations/     # 001_initial_schema.sql, 002_add_password_set_by_user.sql
```

### Environment Variables

**Required:**
- `GEMINI_API_KEY` — Google AI Studio API key
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-only)

**Optional:**
- `GEMINI_MODEL` — Override model (default: `gemini-2.5-flash-lite`)
- `NEXT_PUBLIC_APP_URL` — App URL for links

---

## 🚀 Deployment

### Vercel Setup
1. **Connect GitHub repo** (e.g. `inbarajb91-cloud/parablr`)
2. **Install Supabase integration** (auto-syncs env vars)
3. **Add manual env vars:**
   - `GEMINI_API_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (if not synced)
4. **Deploy** — Auto-deploys on push to `main`

### Supabase Setup
1. **Run migrations:**
   - Via Supabase Dashboard → SQL Editor: run `001_initial_schema.sql`, then `002_add_password_set_by_user.sql`
   - Or via CLI: `supabase db push`
   - Optional: `node scripts/run-migration-002.js` (requires `DATABASE_URL` in `.env.local`; see `scripts/README.md`)

2. **Redirect URL for password reset:** Authentication → URL Configuration → Redirect URLs: add `https://your-app.vercel.app/login?redirect=/reset-password`

3. **Verify RLS policies** are enabled

4. **Test auth** — Sign up a test user

---

## 📊 Database Schema Overview

### Core Tables
- **profiles** — User data (extends auth.users)
- **conversations** — Onboarding chat history
- **scan_criteria** — Job search preferences
- **companies** — Company database
- **jobs** — Job listings
- **user_jobs** — User-job interactions (shortlist, reject, etc.)
- **outreach** — Email outreach tracking
- **resumes** — Resume versions
- **guest_sessions** — Pre-account conversations

### Relationships
- `profiles` ← `conversations`, `scan_criteria`, `user_jobs`, `resumes`
- `companies` — seeded first (ATS type + identifier); `jobs` → `companies`; `user_companies` → `companies`
- `jobs` ← `user_jobs`, `outreach`

---

## 🐛 Known Issues & Limitations

### Current Limitations
1. **No real job data** — Jobs page shows placeholder data
2. **No ATS integration** — Job scanning not implemented
3. **No fit scoring** — AI analysis not wired up
4. **No email sending** — Outreach tracking only (no Gmail OAuth)
5. **No resume export** — PDF generation not implemented

### Technical Debt
- [x] Add unit tests for critical functions (Vitest: criteria merge, summary fallbacks)
- [ ] Add error boundaries for better error handling
- [ ] Add loading states for all async operations
- [ ] Add E2E tests for user flows
- [ ] Optimize bundle size (code splitting)
- [ ] Add analytics (Vercel Analytics or similar)

---

## 📝 Next Immediate Steps

### Priority 1: Seed companies first, then job discovery
1. **Seed companies** — Persist companies to scan (ATS type + identifier); optionally name/career URL from config or filled from ATS on sync
2. **Scan jobs from seeded companies** — Run Greenhouse/Workable (and later Lever) sync per company; upsert jobs with `company_id`
3. **Match per user** — Filter/rank jobs for each user using profile and criteria (and later fit scoring)

### Priority 2: Fit Scoring
1. **Wire up Gemini fit analysis**
   - Use existing `analyzeFit()` in `lib/ai/gemini.ts`
   - Call on job view
   - Display score + reasoning

### Priority 4: Application Tracking
1. **Shortlist functionality**
   - Add to shortlist button
   - Update `user_jobs` table
   - Show in Applications page

---

## 📚 Resources

### Documentation
- **Supabase:** https://supabase.com/docs
- **Next.js:** https://nextjs.org/docs
- **Gemini API:** https://ai.google.dev/gemini-api/docs
- **Vercel:** https://vercel.com/docs

### Key Files
- `supabase/migrations/001_initial_schema.sql` — Database schema
- `lib/ai/gemini.ts` — AI client
- `lib/supabase/auth.ts` — Auth helpers
- `app/api/chat/route.ts` — Chat API
- `.env.example` — Environment variables template

---

## 🎯 Success Metrics (Future)

### User Engagement
- Daily active users (DAU)
- Conversation completion rate
- Account creation rate
- Jobs viewed per session

### Job Discovery
- Jobs found per user
- Fit score distribution
- Shortlist rate
- Application rate

### Platform Health
- API response times
- Error rates
- Uptime
- Cost per user

---

## 📞 Support & Maintenance

### Environment Setup
- See `.env.example` for required variables
- See `run-migration.md` for database setup
- See `SUPABASE_SETUP.md` for Supabase configuration

### Common Issues
1. **"Internal server error" on account creation**
   - Check `SUPABASE_SERVICE_ROLE_KEY` is set in Vercel
   - Verify Supabase integration is connected

2. **Chat not responding**
   - Check `GEMINI_API_KEY` is set
   - Verify rate limits (429 errors)

3. **Database errors**
   - Ensure migration is run
   - Check RLS policies are enabled

---

**Document Version:** 1.2  
**Last Updated:** February 2026  
**Maintained By:** Inbaraj B

