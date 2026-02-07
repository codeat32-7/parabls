# parablr - Project Plan & Status

**Last Updated:** February 2026  
**Version:** 0.3.0  
**Status:** MVP in Development — onboarding and auth complete; story-based criteria and onboarding next, then job discovery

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
- ✅ **Guest session persistence**
  - Local storage fallback
  - Remote storage in Supabase `guest_sessions` table
  - Session expiration (24 hours)

### 3. Main Application Pages
- ✅ **Jobs Page** (`/jobs`) — Job Intelligence tab
  - Job listing UI
  - Fit score display
  - Shortlist/reject actions
- ✅ **Criteria Page** (`/criteria`) — Scan Criteria tab (current: schema-mirror form; next: story-based sections per initiative)
  - Role preferences, location, industry, work mode (GET/PUT API; profile merge on load)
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
- ✅ **Database schema** (`supabase/migrations/001_initial_schema.sql`)
  - `profiles` — User profiles (extends auth.users)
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
  - `/api/guest-session` — Guest session CRUD
  - `/api/jobs` — Jobs list with user interaction status
  - `/api/criteria` — Scan criteria GET/PUT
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
  - `/login` — Sign in (email pre-fill from URL)
  - `/verify-email` — Email verification (redirect to `/reset-password` on success)
  - `/reset-password` — Set password after verification
- ✅ **Email verification flow**
  - Optional at first; reminder after 24h (skippable) and 72h (mandatory)
  - After verification, user directed to set own password
- ✅ **Session management**
  - Middleware protects `/jobs`, `/criteria`, `/applications`, `/resume`; redirects unauthenticated users to `/`
  - Header: sign out, profile dropdown; profile loaded from `/api/profile`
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
1. ✅ **Landing page** — AI chat, custom background, model selector (Gemini 2.5 Flash Lite / Gemini 3 Pro), rounded input bar
2. ✅ **Frictionless onboarding** — Silent account creation, mandatory data collection, 24-message cap, redirect loading screen
3. ✅ **Guest session** — Local + Supabase persistence; cleanup on account creation
4. ✅ **Auth** — Login, verify-email, reset-password; email verification reminders (24h/72h); middleware-protected routes
5. ✅ **Main app pages** — Jobs, Criteria, Applications, Resume wired to real Supabase via API
6. ✅ **Profile & sign out** — Header dropdown, `/api/profile`, `/api/auth/signout`
7. ✅ **Database** — Schema migrated; RLS; service role for server-side ops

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

---

## 📋 Story-Based Criteria & Onboarding (Current Initiative)

**North Star:** "We are not collecting inputs. We are building understanding."

### Goals
- **Scan Criteria page:** Show narrative summaries (2–3 lines per section), not the database schema. Four sections: *What you're looking for*, *Where and how you want to work*, *What you're optimizing for*, *What you want to avoid*. Minimal controls (add role, add location, work mode); edit via conversation, not forms.
- **Onboarding:** Keep one continuous conversation; infer as much as possible; optional signals (e.g. compensation, growth vs stability) dynamic and based on user story.
- **Edit flow:** Multi-turn chat when user clicks "Edit" on a section; AI can ask clarifying questions; intent → update only affected criteria fields → refreshed summaries.

### Implementation Order
1. **Summary generator** — LLM-generated summaries from criteria + profile with guardrails (no hallucination; only use provided data; fallbacks when empty). Expose via GET criteria (e.g. `summaries` in response).
2. **Criteria page story blocks** — Replace schema-mirror UI with four sections driven by `summaries`; add minimal controls that update criteria and refetch summaries.
3. **Edit-by-chat** — New endpoint (e.g. `POST /api/criteria/edit`) for multi-turn edit; intent → field updates → re-summarize; wire Edit button per section to chat UI.
4. **Optional signals and onboarding** — Use existing `compensationMin`/`compensationMax` and `riskAppetite`; add optional field(s) if needed for "growth vs stability"; extend onboarding extraction and seed logic; "optimizing for" summary dynamic and optional.

### Key Files (to add or change)
- **New:** `lib/ai/summaries.ts` — Guardrailed LLM summary generator (criteria + profile → four narrative strings).
- **API:** `app/api/criteria/route.ts` — GET returns `summaries`; new `POST /api/criteria/edit` (or separate route).
- **Page:** `app/(main)/criteria/page.tsx` — Story sections, minimal controls, Edit chat UI.
- **Onboarding:** `lib/ai/prompts.ts`, `lib/supabase/auth.ts` — Optional extraction and seed for new signals.

Detailed plan: see `.cursor/plans/` (Story-Based Criteria and Onboarding) or equivalent plan doc in repo.

---

## 📋 What's Left to Build (Roadmap)

### Phase 0: Story-Based Criteria & Onboarding (Current Focus)
- [ ] **Summary generator** — LLM summaries from criteria + profile; guardrails (no hallucination); four sections.
- [ ] **Criteria page redesign** — Four story blocks + minimal controls; remove schema-mirror form.
- [ ] **Edit-by-chat** — Multi-turn edit endpoint; intent → criteria updates → refreshed summaries.
- [ ] **Optional signals** — Compensation, growth vs stability (dynamic/optional); onboarding extraction and seed.

### Phase 1: Core Job Discovery
- [ ] **ATS Adapters**
  - Greenhouse API integration
  - Lever API integration
  - Generic career page scraper
- [ ] **Company Database**
  - Seed companies by sector
  - Company search/browse
  - "Follow company" functionality
- [ ] **Job Scanning**
  - Background job scanning (cron or queue)
  - Match jobs against user criteria
  - Store jobs in `jobs` table

### Phase 2: AI Fit Scoring
- [ ] **Fit Analysis**
  - AI analysis per job (using Gemini)
  - Score: `strong_fit`, `good_fit`, `stretch`, `poor_fit`
  - Reasoning, skill match, concerns, highlights
- [ ] **Job Recommendations**
  - Show jobs sorted by fit score
  - Filter by fit level
  - Highlight why each job matches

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
- **Frontend:** Next.js 14 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4, shadcn/ui components
- **AI:** Google Gemini 2.5 Flash Lite
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (email/password)
- **Hosting:** Vercel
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
│   ├── (main)/          # Main app (auth required; middleware)
│   │   ├── jobs/
│   │   ├── criteria/
│   │   ├── applications/
│   │   └── resume/
│   ├── api/             # API routes
│   │   ├── chat/        # + optional model (Gemini 2.5 / 3 Pro)
│   │   ├── auth/create-account/, signout/
│   │   ├── guest-session/
│   │   ├── jobs/, criteria/, applications/, resume/, profile/
│   │   └── ...
│   ├── login/, verify-email/, reset-password/
│   └── page.tsx         # Landing (conversation + background)
├── components/
│   ├── auth/
│   ├── chat/
│   ├── layout/
│   └── ui/              # shadcn components
├── lib/
│   ├── ai/              # Gemini client
│   ├── db/              # Supabase helpers
│   ├── supabase/        # Auth & admin clients
│   └── guest-session.ts
├── types/               # TypeScript types
└── supabase/
    └── migrations/      # Database schema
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
1. **Run migration:**
   - Via Supabase Dashboard → SQL Editor
   - Or via CLI: `supabase db push`
   - File: `supabase/migrations/001_initial_schema.sql`

2. **Verify RLS policies** are enabled

3. **Test auth** — Sign up a test user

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
- `companies` ← `jobs`, `user_companies`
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
- [ ] Add error boundaries for better error handling
- [ ] Add loading states for all async operations
- [ ] Add unit tests for critical functions
- [ ] Add E2E tests for user flows
- [ ] Optimize bundle size (code splitting)
- [ ] Add analytics (Vercel Analytics or similar)

---

## 📝 Next Immediate Steps

### Priority 1: Story-Based Criteria & Onboarding (implement now)
1. **Summary generator** — Add `lib/ai/summaries.ts`; guardrailed LLM that turns criteria + profile into four narrative strings; wire into GET `/api/criteria` (return `summaries`).
2. **Criteria page story blocks** — Redesign `app/(main)/criteria/page.tsx`: four sections (What you're looking for, Where and how you work, What you're optimizing for, What you want to avoid) + minimal controls (add role, add location, work mode).
3. **Edit-by-chat** — Add `POST /api/criteria/edit` (section + messages); multi-turn; intent → update criteria → return new summaries; add Edit chat UI per section.
4. **Optional signals** — Use existing compensation and riskAppetite in summary; extend onboarding extraction for optional "optimizing for" signals if needed.

### Priority 2: Job Discovery
1. **Seed company database**
   - Add 50-100 companies by sector
   - Include ATS type (Greenhouse, Lever, custom)
   - Add career page URLs
2. **Build ATS adapters**
   - Greenhouse API client
   - Lever API client
   - Generic scraper for career pages
3. **Job scanning service**
   - Background job to scan companies
   - Store jobs in `jobs` table
   - Match against user criteria

### Priority 3: Fit Scoring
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

