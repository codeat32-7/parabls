# parabls - AI Job Search Platform

## Development Philosophy

**Always think revolutionary first.** When solving problems, start with the best possible solution — what would make users say "I've never seen anything like this." Cost optimization comes second. Build the premium experience first, then find ways to make it sustainable.

Never propose hacky workarounds (pre-recorded clips, browser-native low-quality APIs, etc.) as the primary solution. Research what the best platforms in the world are doing, then aim higher.

## Design Principles

- **Existing color theme must be preserved**: teal-400, indigo-600 gradients, white-on-dark aesthetic. Do not introduce new color palettes without explicit approval.
- **Rich, not minimal**: UI elements should feel alive, polished, and immersive. Lora is a character in the user's story — she should feel like one.
- **Zero perceived latency**: Engineer every interaction to feel instant. Use streaming, pre-warming, parallel execution, and progressive rendering.
- **Voice-first**: The onboarding experience is conversational voice-to-voice. Chat is a secondary transcript view, not the primary interface.

## Tech Stack

- **Framework**: Next.js (App Router)
- **UI**: Tailwind CSS, shadcn/ui components
- **AI**: Google Gemini (gemini-2.5-flash-lite, gemini-3-pro-preview)
- **Database**: Supabase (auth + postgres)
- **Speech**: Web Speech API (STT), TTS provider TBD (ElevenLabs / OpenAI / Gemini Live)

## Key Architecture

- `/app/page.tsx` — Main onboarding (conversational AI)
- `/app/onboarding/page.tsx` — Alternative linear onboarding
- `/components/chat/` — Chat interface components
- `/lib/ai/` — AI integration (Gemini client, prompts)
- `/lib/guest-session.ts` — Guest session persistence
- `/app/api/chat/route.ts` — Chat API endpoint
- `/app/api/auth/create-account/route.ts` — Silent account creation

## Lora (AI Assistant)

Lora is the AI assistant personality. She should feel like a real character — warm, intelligent, and engaging. Not a generic chatbot. Think Samaritan from Person of Interest in terms of presence and capability, but with warmth and personality.
