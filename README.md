# parablr

**parabls** — Jobs found for you.

Conversation-first AI job search platform. Tell us about yourself through a friendly chat, and we'll find opportunities that actually match who you are. The product is branded **parabls** in the UI; the repo and internal identifiers stay `parablr` for compatibility.

## Features

- **Conversation-first onboarding** — No long forms. Chat + optional voice (dictate). Account created when ready.
- **Scan Criteria** — Story-style summaries (what you're looking for, where/how, optimizing for, avoid); edit by chat; quick add role/location/work mode.
- **Job Intelligence** — AI-curated jobs (placeholder data until ATS/scanners are wired).
- **Fit scoring** — Planned: AI analysis per job.
- **Application Review** — Track shortlisted, outreach, rejected.
- **Living Resume** — Auto-generated from profile, editable.
- **Auth** — Login, verify email, set password; sign-out prompt if password not set; "Set your password" on login.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui
- **AI:** Gemini 2.5 Flash Lite (optional Gemini 3 Pro)
- **Database:** Supabase (PostgreSQL), RLS, migrations 001 + 002
- **Auth:** Supabase Auth; proxy for route protection
- **Testing:** Vitest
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
| `NEXT_PUBLIC_APP_URL` | App URL (e.g. `http://localhost:3000`) — **Required for password reset** |

### Vercel Deployment

In Vercel → Project → Settings → Environment Variables, add:

- `GEMINI_API_KEY` — from [Google AI Studio](https://aistudio.google.com) (required for chat)
- `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase anon key
- `NEXT_PUBLIC_APP_URL` — your Vercel URL (e.g. `https://scout-one.vercel.app`)

Redeploy after adding variables.

### Scripts

- `npm run dev` — Development server
- `npm run build` — Production build
- `npm run lint` — ESLint
- `npm run test` — Vitest (single run)
- `npm run test:watch` — Vitest watch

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
  /ai             — Gemini client, summaries
  /db             — Supabase helpers
/scripts         — One-off scripts (e.g. migration runner)
/types           — TypeScript types
proxy.ts         — Route protection (Next.js 16)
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

## Recent work & status

See **[CHANGELOG.md](CHANGELOG.md)** for:

- **Current status** — Product name (parabls), design system (Intelligence-grade dark theme on entry flows), which pages use the dark theme, and what’s unchanged.
- **Change history** — Branding (visual rename, logo), login/reset-password/set-password styling, landing and onboarding dark theme, AIPulseAvatar, Quick Action chips, header layout, and design tokens.

## Configuration Guides

- **[PASSWORD_RESET_SETUP.md](PASSWORD_RESET_SETUP.md)** — Complete guide for password reset configuration, troubleshooting redirect issues, and Supabase redirect URL whitelisting
- **[SUPABASE_SETUP.md](SUPABASE_SETUP.md)** — Database migrations and initial Supabase setup

## Next Steps (Planned)

1. **Job discovery** — Seed company DB; ATS adapters (Greenhouse, Lever); job scanning
2. **Fit scoring** — AI analysis per job
3. **Contact finding** — Email discovery for outreach
4. **Gmail OAuth** — Send emails from user's Gmail
5. **Resume export** — PDF generation

## License

Private — All rights reserved.
