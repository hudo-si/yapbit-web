# Yapbit Early Access — Development Roadmap

**Goal:** Ship a functional, premium early-access website quickly. Keep it simple enough for a solo developer to build and maintain.

## 1. Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + Geist
- Framer Motion (Motion for React)
- Supabase PostgreSQL + Auth (email OTP)
- Sarvam AI — speech-to-text
- LLM — benchmark Gemini Flash and Groq; choose one
- Zod — API and AI output validation
- Browser MediaRecorder — voice capture
- Vercel — hosting

One repository, one Next.js application, one database. No separate backend.

## 2. Development order

### Step 1 — Setup
- [ ] Initialize Next.js with TypeScript, Tailwind and App Router.
- [ ] Install Motion, Supabase SDK, Zod and Lucide icons.
- [ ] Configure environment variables and Supabase.
- [ ] Define typography, colours, buttons and reusable surface styles.

### Step 2 — Voice engine
- [ ] Capture microphone audio on press-and-hold; upload on release.
- [ ] Support a focused desktop shortcut and mobile microphone button.
- [ ] Build one server-side voice endpoint.
- [ ] Send the audio to Sarvam AI, then send the transcript to the selected LLM.
- [ ] Return editable polished text for Write or structured task/reminder data for Actions.
- [ ] Handle permission errors, processing failures, retries and recording limits.

**Done when:** A real recording successfully produces useful text or task data.

### Step 3 — Playground
- [ ] Build the Write / Actions switch and shared playground.
- [ ] Build generic Messages and Email composers with editable results.
- [ ] Build Actions cards with task titles and dates/times only when provided.
- [ ] Add idle, listening, processing, result and error states.
- [ ] Animate the listening edge glow and voice-to-card transition.
- [ ] Test both desktop and mobile.

**Done when:** A visitor can experience the actual voice pipeline without leaving the website.

### Step 4 — Early access and referrals
- [ ] Implement email signup and OTP verification using Supabase Auth.
- [ ] Store a unique referral code for each verified account.
- [ ] Capture referral attribution from the URL.
- [ ] Count eligible, unique verified invitees; prevent duplicates and self-referrals.
- [ ] Show a compact success panel with link, copy, share and progress.
- [ ] Implement reward progress once the entitlement rules are finalized.

Current milestone concept: verified signup = 1 month Pro; 3 verified referrals = 3 months; 10 = 12 months. Final reward terms are not yet confirmed.

### Step 5 — Website UI
- [ ] Navigation: logo, section links and early-access CTA.
- [ ] Hero: clear product introduction and Try Yapbit / Join Early Access CTAs.
- [ ] About: explain Write and Actions with minimal copy.
- [ ] Experience: integrate the live playground.
- [ ] Early access: signup, milestone cards and referral success panel.
- [ ] FAQ and contact: accessible accordion and simple contact form.
- [ ] Footer: oversized wordmark, blue aura, CTA and legal links.

Design: Geist, spacious layouts, light-to-dark transition, #020619 → #DBF5FE signature colours, controlled glass, rounded buttons and restrained motion. Hero layout and exact copy can be finalized during implementation.

### Step 6 — Launch
- [ ] Check Chrome, Safari and mobile recording behaviour.
- [ ] Test voice accuracy, latency, retries, signup and referral credit.
- [ ] Keep provider keys server-side; validate inputs and AI outputs.
- [ ] Set rate limits, audio limits, privacy/retention rules and cost caps.
- [ ] Configure production SMTP, contact delivery, SEO and legal pages.
- [ ] Deploy to Vercel and run an end-to-end smoke test.

## 3. Simple folder structure

```text
app/
  page.tsx
  layout.tsx
  globals.css
  api/
    voice/
    referral/
    contact/
components/
  sections/
  playground/
  ui/
lib/
  supabase/
  voice.ts
  referrals.ts
public/
```

Add folders only when needed. Use React state for local UI and ordinary server-side functions for shared logic.

## 4. Still to decide

- LLM provider and model after a small writing benchmark.
- Browser-compatible desktop shortcut and mobile fallback.
- Audio format, duration/size limits and retention.
- SMTP provider, OTP limits and contact delivery.
- Reward stacking, redemption and abuse policies.

Resolve these only when their development step requires them.

## 5. Out of scope

- Microservices, Redis, queues and complex state management.
- Streaming or WebSockets for the first release.
- External app control, message sending and calendar/reminder integrations.
- Full account dashboard or password-based registration.
- Premature abstractions and elaborate architecture documents.

**Target:** A focused 7–10 day implementation, subject to voice API testing and verification setup. Keep each phase usable before moving to the next.
