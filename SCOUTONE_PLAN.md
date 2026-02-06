# ScoutOne - Project Plan & Status

**Last Updated:** February 6, 2026  
**Version:** 0.1.0  
**Status:** MVP in Development

---

## 📋 Executive Summary

**ScoutOne** is a conversation-first AI job search platform that eliminates traditional forms. Users chat with an AI assistant (Scout) to build their profile, and the platform automatically finds and scores job opportunities from ATS systems and company career pages.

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
  - Full-screen chat interface
  - Guest session management (localStorage + Supabase)
  - Account creation modal when ready
  - "Start new conversation" functionality
- ✅ **AI chat integration** with Gemini 2.5 Flash Lite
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
- ✅ **Criteria Page** (`/criteria`) — Scan Criteria tab
  - Role preferences
  - Location preferences
  - Industry/sector selection
  - Work mode preferences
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
  - `/api/chat` — AI conversation endpoint
  - `/api/auth/create-account` — Account creation with profile mapping
  - `/api/guest-session` — Guest session CRUD

### 5. AI Integration
- ✅ **Gemini 2.5 Flash Lite** integration
  - Model: `gemini-2.5-flash-lite` (default)
  - Configurable via `GEMINI_MODEL` env var
  - System prompts for onboarding conversation
  - JSON response parsing with fallbacks
  - Rate limit handling (429 errors)

### 6. Authentication & User Management
- ✅ **Supabase Auth** (email/password)
- ✅ **Account creation flow**
  - Guest session → Account creation
  - Profile creation from extracted data
  - Conversation history migration
  - Service role key for RLS bypass
- ✅ **Session management**
  - Auto-redirect logged-in users to `/jobs`
  - Guest session cleanup on account creation

### 7. Error Handling & Polish
- ✅ **Robust error handling**
  - Friendly error messages (no raw API JSON)
  - Environment variable validation
  - Clear error messages for missing config
- ✅ **Conversation sanitization**
  - Removes raw JSON/errors from restored conversations
  - Ensures clean UI on page load
- ✅ **Scroll-to-bottom** in chat interface
- ✅ **Modal state management** (defaults sync on open)

### 8. Deployment
- ✅ **Vercel deployment** configured
- ✅ **GitHub integration** (`inbarajb91-cloud/scout-one`)
- ✅ **Environment variables** documented
- ✅ **Supabase ↔ Vercel integration** (auto-sync env vars)

---

## 🚧 Current Status

### Working Features
1. ✅ Landing page with AI chat
2. ✅ Guest session persistence
3. ✅ Account creation (with Supabase service role key)
4. ✅ Main app pages (UI complete)
5. ✅ Database schema (migrated)
6. ✅ Auth flow (signup → redirect to `/jobs`)

### Known Issues Fixed
- ✅ JSON showing in chat UI → Fixed (parse from code blocks)
- ✅ Rate limit errors showing raw JSON → Fixed (friendly messages)
- ✅ Scroll not working → Fixed (sentinel div)
- ✅ Modal defaults not updating → Fixed (useEffect sync)
- ✅ Account creation failing → Fixed (service role key + env validation)

---

## 📋 What's Left to Build (Roadmap)

### Phase 1: Core Job Discovery (Next Priority)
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
- [ ] **Shortlist Management**
  - Add/remove from shortlist
  - Notes per job
  - Status tracking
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
scoutone/
├── app/
│   ├── (main)/          # Main app (requires auth)
│   │   ├── jobs/
│   │   ├── criteria/
│   │   ├── applications/
│   │   └── resume/
│   ├── api/             # API routes
│   │   ├── chat/
│   │   ├── auth/create-account/
│   │   └── guest-session/
│   └── page.tsx         # Landing (conversation)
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
1. **Connect GitHub repo** (`inbarajb91-cloud/scout-one`)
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

### Priority 1: Job Discovery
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

### Priority 2: Fit Scoring
1. **Wire up Gemini fit analysis**
   - Use existing `analyzeFit()` in `lib/ai/gemini.ts`
   - Call on job view
   - Display score + reasoning

### Priority 3: Application Tracking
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

**Document Version:** 1.0  
**Last Updated:** February 6, 2026  
**Maintained By:** Inbaraj B

