# AGENTS.md — Yapbit Early Access

## Goal
Build and ship a premium, functional early-access website quickly. Yapbit is a voice-first product that turns natural speech into polished writing and in-app tasks. The website must demonstrate the experience, not just collect emails.

Read `Yapbit_Development_Roadmap.md` if available. Follow the existing repository and this file; ask before changing agreed product requirements or the stack.

## Tech stack
- Next.js App Router, TypeScript, Tailwind CSS and Geist.
- Framer Motion (Motion for React) for interactive animation; CSS for simple glows and transitions.
- Supabase PostgreSQL + Auth (email OTP), using the server-side SDK where appropriate.
- Sarvam AI for speech-to-text; one LLM call per recording for writing or tasks.
- Zod for untrusted request and AI output validation.
- Browser MediaRecorder for audio capture; Vercel for deployment.

The LLM is undecided: benchmark Gemini Flash and the shortlisted Groq model before selecting one. SMTP provider, exact hotkey, audio limits and final reward rules are also pending. Do not assume they are finalized.

## Development rules
- Keep one Next.js application and one database. Prefer ordinary functions, React local state and small reusable components.
- Inspect the existing project first. Reuse its package manager, conventions and configuration. Scaffold only if necessary.
- Build the smallest complete solution for the current task. No speculative abstractions, extra packages, microservices, Redis, queues, streaming or separate backend.
- Use Server Components by default; Client Components only for browser APIs, state and interactions.
- Keep API keys and privileged database operations server-side. Never commit secrets; document required variables in `.env.example` without real values.
- Validate inputs and provider outputs, handle failure states, and ensure database access policies enforce authorization. Never fabricate successful API calls or test results.
- Do not overwrite unrelated work, delete files or reset the repository. Ask before destructive changes or production deployments.

## Product requirements

### Website
Single-page layout: navigation → hero → about → experience playground → early access/referrals → FAQ/contact → footer. Add legal pages as needed.

Style: premium, spacious and minimal; Geist, tight headline tracking, rounded buttons, controlled glass and a light-to-dark theme progression. Signature gradient: #020619 to #DBF5FE. Use Motion for meaningful transitions, responsive layouts and reduced-motion support. Avoid decorative clutter.

### Playground
- Shared Write / Actions switch and rounded panel.
- Focused desktop hold-to-speak shortcut; mobile press-and-hold mic; provide an accessible button fallback.
- Idle → listening (edge glow) → processing (pulse) → result; clear permission/error/retry states.
- Capture finite clips, upload on release, stop microphone tracks on completion/cancel.
- Server pipeline: audio → Sarvam STT → LLM → validated result.
- Write: preserve facts, intent and tone; remove fillers, resolve self-corrections, format for context. Editable Messages and Email simulations; retain transcript for retry on LLM failure.
- Actions: extract task/reminder cards with optional date/time only when supported by speech. Never invent schedule details.
- No actual sending, external app control or calendar/reminder scheduling.

### Growth
- Email signup → OTP verification → stable unique referral link → compact share/progress panel.
- Capture referral attribution from URL; count only eligible verified invitees. Enforce uniqueness and prevent self-referral and duplicate credit in the database.
- Current milestone concept: verified signup = 1 month Pro; 3 verified referrals = 3 months; 10 = 12 months. Stacking/redemption/entitlements are not finalized.
- No full dashboard or password registration.

## Build order
1. Project foundation, dependencies, global styles and environment template.
2. Voice capture, server route and real STT/LLM pipeline.
3. Write/Actions playground and responsive interactions.
4. Email OTP, referral records and sharing/progress.
5. Remaining website sections and visual polish.
6. Security, rate limits, provider quotas, privacy/retention, contact/SMTP, browser testing and deployment readiness.

## Verification
- After changes, run the relevant lint, typecheck, test or build commands available in the repository.
- Manually verify affected UI flows at desktop and mobile widths when possible.
- Check recording permission, cancellation and failed requests; test OTP and referral deduplication when implementing them.
- Report what changed, actual verification results and unresolved blockers. Do not claim integrations work without testing them.

## First task
Inspect the existing project. Complete only the foundation: Next.js setup if needed, agreed dependencies, design tokens, minimal structure and `.env.example`. Verify that the project runs/builds before starting the voice engine. Leave credential-dependent integrations pending until credentials and provider choices are available.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
