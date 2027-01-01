# BriefReady

BriefReady turns one pasted client project request into an editable, evidence-backed project brief **without presenting assumptions as facts**.

Every **Confirmed** and **Unclear** item must carry a verbatim quote from the request, verified deterministically on the server. Vague words (`modern`, `simple`, `ASAP`, `quickly`, etc.) and hedged phrasing (`maybe`, `probably`, `possibly`, `if possible`, etc.) are flagged and can **never** be marked **Confirmed**.

## Features by Phase

- **Phase 1 — Core flow**
  - Large pasted request box, **Try a sample** button (sample input only, never fabricated output), and **Analyse** button.
  - Original request displayed beside the structured review (with toggle to inspect the sanitized copy sent to Gemini).
  - Extracts `deliverable`, `feature`, `constraint`, `date`, and `responsibility` items labelled **Confirmed**, **Unclear**, or **Missing**.
  - Flags vague terms and hedged wording; audits 6 fixed required decisions: `pages`, `features`, `content_provider`, `deadline`, `budget`, `definition_of_done`.
- **Phase 2 — Quote verification**
  - Server-side exact substring check (`findQuoteSpan` / `verifyQuoteMatch`). Mismatched quotes are downgraded and can never be Confirmed.
  - Clicking any item, decision, question quote, or blocker highlights and scrolls directly to its verbatim quote in the request panel (auto-switching to the masked copy if a quote references `[EMAIL_1]` / `[PHONE_1]`).
- **Phase 3 — Brief output & client questions**
  - Editable brief and deliverables checklist populated **only** with Confirmed, quote-verified items. Everything else defaults to **`To be confirmed`**.
  - Copy-ready Markdown export and prioritised client questions (`High` / `Medium` / `Low`) with individual and bulk copy buttons.
- **Phase 4 — Client answer link**
  - Unguessable (256-bit random), expiring client link (`/c/[token]`) with **no login** required.
  - Client sees **only** open questions and their related quotes — never the full request or internal notes.
  - Vague phrases present 2–3 possible meanings plus **Something else**, with **none preselected**.
  - Owner holds a **separate secret token** (`x-owner-token` header). Both owner and client tokens are stored **only as SHA-256 hashes** in Supabase Postgres.
  - Owner reviews pending answers with a **Before → After** diff preview and accepts or rejects each before the brief is updated.
- **Phase 5 — Readiness view**
  - Computes a kickoff readiness score (0–100%) and readiness tier based strictly on confirmed, quote-verified decisions.
  - Ranks open decisions and unresolved items by how severely they block delivery work (`budget` → `pages` → `deadline` → `features` → `content_provider` → `definition_of_done`).

## Tech Stack

- **Next.js 15** (App Router, TypeScript) & **Tailwind CSS v4**
- **Server route handlers** (all Gemini and Supabase calls stay strictly server-side)
- **Gemini API** (`generateContent` REST with `responseMimeType: "application/json"`, `responseSchema`, timeout via `AbortController`, and **Zod** validation)
- **Supabase Postgres** (server-only `@supabase/supabase-js` using `SUPABASE_SERVICE_ROLE_KEY`; RLS locked down with zero browser/anon access)
- **Vitest** for unit testing
- Ready for deployment on **Vercel**

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` (never commit `.env.local` to Git):

   ```bash
   cp .env.example .env.local
   ```

   Fill in:
   - `GEMINI_API_KEY` — Server-side Gemini API key (never prefix with `NEXT_PUBLIC_`).
   - `GEMINI_MODEL` — e.g. `gemini-2.5-flash`.
   - `GEMINI_TIMEOUT_MS` — Optional timeout in ms (default `30000`).
   - `SUPABASE_URL` — Your Supabase project URL (required for Phase 4 saving & client links).
   - `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase service role key (never expose to browser).
   - `APP_BASE_URL` — Optional public origin for generated client links (falls back to request origin).
   - `CLIENT_LINK_TTL_HOURS` — Optional client link expiry window (default `168` = 7 days).

3. **Apply the Supabase SQL schema**

   Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql). This creates `briefs`, `client_links`, and `client_answers`, enables Row Level Security with no `anon`/`authenticated` policies, and revokes direct browser access.

4. **Run locally**

   ```bash
   npm run dev
   ```

   Visit `http://localhost:3000`.

5. **Run checks & tests**

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

## Architecture

```text
src/
├── app/
│   ├── page.tsx                        # Main workspace (Review, Readiness, Editable brief, Questions, Share & review)
│   ├── c/[token]/page.tsx              # Public client answer page (questions + quotes only, no login)
│   └── api/
│       ├── analyse/route.ts            # Rate limit -> Zod -> PII mask -> Gemini JSON -> Zod -> quote/label verification
│       ├── briefs/route.ts             # Save brief + issue separate ownerToken + expiring client link
│       ├── briefs/[id]/route.ts        # GET/PATCH brief (requires x-owner-token)
│       ├── briefs/[id]/share/route.ts  # Create/rotate expiring client link (requires x-owner-token)
│       ├── briefs/[id]/review/route.ts # Accept/reject client answers with diff (requires x-owner-token)
│       └── client/[token]/route.ts     # Public GET questions + POST answers (validates expiry & choices)
├── lib/
│   ├── pii.ts                          # Email & phone masking before AI calls
│   ├── rate-limit.ts                   # Sliding-window rate limiter
│   ├── schemas.ts                      # Zod schemas for inputs, Gemini output, and client answers
│   ├── gemini.ts                       # Server-only Gemini client with prompt-injection delimiters & timeout
│   ├── labelling.ts                    # Vague/hedged detection, exact quote verification, 6-decision check
│   ├── brief-builder.ts                # Confirmed-only brief draft, Markdown export, prioritised questions
│   ├── answer-diff.ts                  # Pure before -> after diff preview & accepted answer application
│   ├── readiness.ts                    # Kickoff readiness score & blocker ranking
│   ├── security.ts                     # 256-bit token generation, SHA-256 hashing, timing-safe comparison
│   ├── db.ts                           # Server-only Supabase Postgres repository
│   └── sample.ts                       # Sample input text for "Try a sample"
└── components/                         # Accessible, mobile-friendly UI components
supabase/
└── schema.sql                          # Locked-down Postgres schema
tests/
├── pii.test.ts                         # Email/phone masking & date/currency preservation
├── labelling.test.ts                   # Vague/hedged rules, exact quote checks, highlight spans
├── brief-builder.test.ts               # Confirmed-only draft & question prioritization
├── security.test.ts                    # Token entropy, hashing, timing-safe checks, answer diffs
└── readiness.test.ts                   # Blocker ranking & readiness scoring
```

## Security & Quality Notes

- **No secrets in Git or browser**: All Gemini and Supabase credentials are read strictly from server environment variables; no `NEXT_PUBLIC_` secret keys exist.
- **No direct browser DB access**: All database access passes through server route handlers; RLS is enabled with no public policies.
- **PII masking**: Emails and phone numbers are replaced with `[EMAIL_n]` / `[PHONE_n]` before calling Gemini.
- **Prompt-injection defense**: Pasted requests are isolated inside `<CLIENT_REQUEST>...</CLIENT_REQUEST>` delimiters (closing tags neutralized) and explicitly designated as untrusted data.
- **No mock data as real output**: Missing `GEMINI_API_KEY`/`GEMINI_MODEL` or Supabase keys return honest `503` setup errors instead of fake analysis or fake persistence.
- **Rate limiting on Vercel**: `src/lib/rate-limit.ts` uses an in-memory sliding window per server isolate. For strict global rate limiting across scaled serverless instances, swap the store for Upstash Redis or a Postgres counter table.

## Deploying to Vercel

1. Push the repository to Git (verify `.env.local` is ignored).
2. Import the project in Vercel.
3. Configure `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel Project Settings → Environment Variables.
4. Deploy.
