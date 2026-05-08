# SpendWise AI Audit

SpendWise is a free AI spend audit tool for startup founders and engineering managers who pay for Cursor, Copilot, Claude, ChatGPT, Gemini, Windsurf, and direct model APIs. It shows an instant per-tool recommendation, total monthly and annual savings, a public share URL, and a post-value lead capture flow for Credex.

Deployed URL: TODO

## Screenshots

Add three screenshots or a 30-second Loom/YouTube walkthrough after deploying:

- TODO: landing and input form
- TODO: audit results hero
- TODO: shared public report

## Quick Start

```bash
npm install
npm run dev
npm test
npm run lint
```

Create `.env.local` from `.env.example` to enable Anthropic summaries, Supabase lead storage, and Resend email delivery. Without those keys, the app still runs with deterministic summary fallback and no-op lead storage.

## Deploy

Deploy to Vercel, Netlify, or Cloudflare Pages. Set `NEXT_PUBLIC_SITE_URL`, `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` in the host environment.

## Decisions

1. I used Next.js with TypeScript because the assignment needs both a polished client flow and server routes for LLM summary, lead capture, and transactional email.
2. The audit math is hardcoded and deterministic in `lib/auditEngine.ts`; using an LLM for financial calculations would make the result less debuggable.
3. Share links encode a sanitized public audit payload in the URL so the viral loop works even before Supabase is configured.
4. Supabase and Resend are integrated through REST APIs instead of SDKs to keep the dependency surface small.
5. The form asks for email only after value is shown, matching the product constraint and reducing visitor drop-off.
