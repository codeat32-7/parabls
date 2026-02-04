# ScoutOne

**Your AI job scout — Jobs found for you.**

> Latest deploy: trigger rebuild

ScoutOne is a conversation-first AI job search platform. Tell us about yourself through a friendly chat, and we'll find opportunities that actually match who you are.

## Features

- **Conversation-first onboarding** — No long forms. One question at a time.
- **Job Intelligence** — AI-curated jobs from companies you follow (ATS + career pages).
- **Fit scoring** — Every job comes with AI analysis: why it's a good fit (or not).
- **Scan Criteria** — Control how AI searches: roles, locations, sectors, work mode.
- **Application Review** — Track shortlisted jobs, outreach sent, and rejected (with reasons).
- **Living Resume** — Auto-generated from onboarding, editable, shareable link.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, shadcn/ui
- **AI:** Gemini 1.5 Flash (Google AI Studio)
- **Database:** Supabase (Postgres) — in-memory placeholder for now
- **Hosting:** Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Install & Run

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

Create `.env.local` and add (see `.env.example`):

| Variable | Description |
|----------|-------------|
| `GEMINI_API_KEY` | Get from [Google AI Studio](https://aistudio.google.com) — required for AI features |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (when you add Supabase) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_APP_URL` | App URL (e.g. `http://localhost:3000`) |

### Vercel Deployment

In Vercel → Project → Settings → Environment Variables, add:

- `GEMINI_API_KEY` — from [Google AI Studio](https://aistudio.google.com) (required for chat)
- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon key
- `NEXT_PUBLIC_APP_URL` — your Vercel URL (e.g. `https://scout-one.vercel.app`)

Redeploy after adding variables.

## Project Structure

```
/app
  /onboarding     — Chat-based onboarding
  /(main)
    /jobs         — Job Intelligence (scan, fit scores, shortlist/reject)
    /criteria     — Scan Criteria (roles, locations, sectors)
    /applications — Application Review (shortlisted, outreach, rejected)
    /resume       — Living resume / public profile
  /api
    /chat         — AI conversation (onboarding)
/components
  /layout         — Sidebar, header
  /ui             — shadcn components
/lib
  /ai             — Gemini client
  /db             — Supabase / in-memory store
/types            — TypeScript types
```

## Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/onboarding` | Conversation onboarding (before main app) |
| `/jobs` | Job Intelligence — scan jobs, view fit scores |
| `/criteria` | Scan Criteria — roles, locations, sectors |
| `/applications` | Application Review — shortlisted, outreach, rejected |
| `/resume` | Resume / public profile |

## Next Steps (Planned)

1. **Supabase** — Replace in-memory store with real database + auth
2. **Gemini integration** — Wire onboarding chat to Gemini API
3. **ATS adapters** — Greenhouse, Lever job fetching
4. **Company database** — Seed companies by sector, follow companies
5. **Fit scoring** — AI analysis per job
6. **Contact finding** — Email discovery for outreach
7. **Gmail OAuth** — Send emails from user's Gmail

## License

Private — All rights reserved.
