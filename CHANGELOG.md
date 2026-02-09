# Changelog & current status

## Current status (as of last update)

- **Product name (user-facing):** **parabls** — all lowercase; used in UI, titles, and copy. Repo and internal identifiers remain `parablr` (storage keys, package name, API, comments) to avoid breakage.
- **Design system:** Intelligence-grade dark theme on entry flows: radial charcoal/black background, glassmorphism (frosted glass) surfaces, teal-to-indigo gradient CTAs, AIPulseAvatar for the AI. Main app (jobs, criteria, applications, resume) still uses the existing light theme.
- **Pages with dark theme:** Landing (`/`), Sign-in (`/login`), Set password dialog (from login), Reset password (`/reset-password`), Onboarding (`/onboarding`). All use the same radial gradient, glass cards/inputs, and gradient buttons.
- **Routing & behavior:** Unchanged. No new routes; auth, onboarding, and chat flows work as before.

---

## Change history

### Branding: parabls (visual only)

- **Scope:** User-visible text and logo only. No changes to storage keys, `package.json` name, API, or `// parablr` comments.
- **Updates:**
  - **Copy:** All user-facing "parablr" → "parabls" in: `app/page.tsx`, `app/layout.tsx`, `app/login/page.tsx`, `app/reset-password/page.tsx`, `app/verify-email/page.tsx`, `app/onboarding/page.tsx`, `components/layout/sidebar.tsx`, `components/layout/header.tsx`, auth modals, `app/(main)/criteria/page.tsx`, `lib/ai/prompts.ts`, `lib/constants.ts` (`APP_NAME = 'parabls'`).
  - **Logo:** New "parabls" logo image placed at `public/parablr-logo.png` (path kept for compatibility). Logo image removed from login and landing headers; header shows text "parabls" only.
  - **First-message check:** In `app/page.tsx`, the check for the initial assistant message accepts both "parablr" and "parabls" so old and new conversations both work.
- **Unchanged:** `parablr_chat_model`, `parablr_criteria_mapped`, `parablr_guest_session_id`, `parablr_guest_data`; `APP_DESCRIPTION` set to "Jobs found for you" (tagline only).

### Login page

- **Art background (CSS-only):** Radial gradient plus soft blurred blobs (no image asset) for a warmer look.
- **Later:** Full dark theme: radial gradient `radial-gradient(circle at top right, #111827, #000000)`, glass card (`bg-white/5 backdrop-blur-[20px] border border-white/10`), dark inputs (`bg-black/40 border-white/10 text-white`), Sign In button with `from-teal-400 to-indigo-600` gradient, teal links. Set password **dialog** (opened from login) restyled with same glass and dark inputs.
- **Logo:** Image removed; "parabls" text only, larger (`text-4xl`). Secondary links grouped with clearer hierarchy (Start a conversation primary, Set your password secondary).

### Reset password page (`/reset-password`)

- **Dark theme:** Same as login: radial gradient, glass card for all states (verifying, form, success, loading fallback). Dark inputs, gradient "Set Password" button, text-only "parabls", no logo image. Success state uses teal check icon and white/70 text.
- **Password reset redirect fix (Feb 2026):** Fixed issue where password reset links redirected to Vercel domain root instead of `/reset-password` page. Updated redirect URL handling to use `NEXT_PUBLIC_APP_URL` environment variable, improved token extraction from URL hash, and added debugging logs. See [PASSWORD_RESET_SETUP.md](./PASSWORD_RESET_SETUP.md) for configuration requirements.

### Landing page (`/`) and header

- **Background:** Switched from image + blobs to radial gradient only (`radial-gradient(circle at top right, #111827, #000000)`).
- **Header:** "Your AI job scout" removed. Logo image removed; "parabls" text only, larger with left spacing. Model dropdown, "Start new conversation", and "Sign In" turned into clear buttons (outline + gradient). **Positioning:** Right-side controls given `ml-auto` and `pr-2` so they sit at the far right.
- **Overlays/banners:** Redirect overlay, "Creating your account", and error banner restyled for dark (glass/amber on dark).

### Onboarding (two surfaces)

1. **Landing chat** (`app/page.tsx` + `components/chat/chat-interface.tsx`)
   - **Dark theme:** Radial background, glass header. Chat: glass message bubbles, dark input bar, teal–indigo Send button.
   - **AIPulseAvatar:** New component `components/chat/ai-pulse-avatar.tsx` — teal/indigo gradient pill with "AI" label and ping/pulse animation. Used for assistant messages and loading state; user keeps simple "U" avatar with dark styling.
   - **Quick Action chips:** Above the input bar: "I'm a Developer", "Market Insights", "Job Matching". Shown when `messages.length <= 2`. Click sends that phrase as the user message.
   - **Bubbles:** Assistant = glass (`bg-white/5 backdrop-blur-[20px] border-white/10`); user = `bg-teal-500/20 border-white/10`. Input container and Send button use same glass/gradient treatment.

2. **Dedicated onboarding** (`/onboarding`)
   - **Layout/UX (pre–dark theme):** Full-width progress bar and "Step X of 10" in header; completion CTA "Go to jobs" with auto-redirect; input area with safe-area padding and touch-friendly heights.
   - **Dark theme:** Same radial gradient, glass header and progress bar (fill = teal–indigo gradient). AIPulseAvatar and glass bubbles; same Quick Action chips above input; "Go to jobs" with gradient; helper text `text-white/60`.

### Design tokens (dark theme, Tailwind)

- **Page background:** `style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}`.
- **Glass surface:** `bg-white/5 backdrop-blur-[20px] border border-white/10`.
- **Inputs:** `bg-black/40 border border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50`.
- **Primary CTA:** `bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90 disabled:opacity-50`.
- **Muted/links:** `text-white/70`, `text-teal-400 hover:text-teal-300`.

### Files touched (summary)

| Area | Files |
|------|--------|
| Branding / copy | `app/page.tsx`, `app/layout.tsx`, `app/login/page.tsx`, `app/reset-password/page.tsx`, `app/verify-email/page.tsx`, `app/onboarding/page.tsx`, `components/layout/sidebar.tsx`, `components/layout/header.tsx`, auth modals, `app/(main)/criteria/page.tsx`, `lib/ai/prompts.ts`, `lib/constants.ts` |
| Logo | `public/parablr-logo.png` (asset replaced; path unchanged) |
| New component | `components/chat/ai-pulse-avatar.tsx` |
| Chat UI | `components/chat/chat-interface.tsx` |
| Entry / auth | `app/page.tsx`, `app/login/page.tsx`, `app/reset-password/page.tsx`, `app/onboarding/page.tsx` |

---

## Not changed (by design)

- **Routing:** All routes and redirects unchanged.
- **Storage keys:** `parablr_chat_model`, `parablr_criteria_mapped`, `parablr_guest_*` kept for compatibility.
- **Package name:** `parablr` in `package.json` / `package-lock.json`.
- **Comments / logs:** `// parablr` and `[parablr]` in code left as-is.
- **Main app UI:** Jobs, Criteria, Applications, Resume, sidebar, and main layout still use the existing (light) theme and components.
