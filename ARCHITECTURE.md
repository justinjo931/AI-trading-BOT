# Architecture

```mermaid
flowchart TD
  A["Visitor enters AI stack"] --> B["Client form state in localStorage"]
  B --> C["Deterministic audit engine"]
  C --> D["Results page with savings and reasons"]
  D --> E["/api/summary"]
  E --> F{"Anthropic key configured?"}
  F -->|yes| G["LLM personalized paragraph"]
  F -->|no or failure| H["Templated fallback summary"]
  D --> I["Public share URL with sanitized payload"]
  D --> J["Lead capture form"]
  J --> K["/api/leads"]
  K --> L["Supabase audit_leads table"]
  K --> M["Resend confirmation email"]
```

## Data Flow

The user enters team size, use case, tool, plan, monthly spend, and seat count. The client stores this draft in `localStorage`, calls the deterministic audit engine, then renders per-tool recommendations and totals. The result is sent to `/api/summary`; Anthropic generates a short paragraph when configured, otherwise the fallback summary from the same engine is used. Lead capture posts the audit and contact fields to `/api/leads`, which rate limits by IP, rejects honeypot submissions, stores to Supabase, and sends a Resend confirmation email when environment variables exist.

## Stack Choice

Next.js and TypeScript fit the scope because the product needs a real web app, shareable routes, Open Graph metadata, and backend endpoints without a separate server. Plain CSS keeps the UI fully owned instead of relying on a dashboard template.

## Scaling to 10k Audits per Day

I would move rate limiting to Upstash Redis or Cloudflare Turnstile, persist every audit result in Supabase instead of URL encoding, add background email retries with a queue, cache pricing data with versioned effective dates, and instrument conversion events from audit start through consultation booked.
