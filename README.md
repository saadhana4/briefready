# BriefReady

**Stop guessing. Start building.** BriefReady turns a vague client message into an editable, quote-verified project brief.

**Live app:** https://briefready-pi-seven.vercel.app/

## The problem

Project requests often leave out pages, features, deadline, budget or the definition of done. Guessing leads to mismatched expectations and rework.

## Features

- Labels points as **Confirmed**, **Unclear** or **Missing**
- Checks in code that each quote exists in the request; click an item to highlight it
- Flags vague words ("modern", "ASAP") and hedged wording ("maybe")
- Audits six decisions: pages, features, content provider, deadline, budget, definition of done
- Editable brief and checklist pre-filled only from Confirmed items
- Prioritised client questions with copy buttons
- Expiring client answer link, with owner review before the brief changes
- Readiness score that ranks what blocks kickoff
- Light and dark themes

## How it works

1. Emails and phone numbers are masked on the server.
2. Gemini returns structured JSON, validated with Zod.
3. Code verifies each quote and applies the labelling rules.
4. Supabase stores the data needed for client answer links.

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS, Gemini API, Zod, Supabase (Postgres), Vercel.

## Run locally

```bash
git clone https://github.com/saadhana4/briefready.git
cd briefready
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Run `supabase/schema.sql` in the Supabase SQL Editor, then fill in `.env.local`:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Model name |
| `GEMINI_TIMEOUT_MS` | AI request timeout in milliseconds |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (server only) |
| `CLIENT_LINK_TTL_HOURS` | Client link lifetime |

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Security and privacy

- API keys stay on the server.
- Client and owner tokens are stored as SHA-256 hashes.
- Row Level Security is enabled with no public policies.
- Pasted text is treated as data, not instructions.
- Masking covers emails and phone numbers only. Do not paste other sensitive information.
- Free-tier Gemini prompts may be used to improve Google products.

## Known limitations

- Designed for English requests, one at a time
- AI labels can be wrong; review the brief before sending it
- Recent briefs are saved only in the current browser
- Rate limiting is in memory, so it is not strict across server instances

## Future scope

Scope change guard, client sign-off, version history, Tamil and Hindi support.

## Author

Saadhana K, Sri Krishna College of Engineering and Technology, Coimbatore
