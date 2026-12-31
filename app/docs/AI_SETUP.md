# NEXUS AI — AI Setup (Phase 07: AI Intelligence Engine)

Phase 07 adds the mentor chat (`/mentor`), the AI hub (`/ai`: projects,
interview questions/evaluate, resume feedback, skill-gap, roadmap), and
the API under `/api/v1/ai/*`. It works out of the box in **demo mode**
and goes live with any OpenAI-compatible provider. **No paid call is
ever made unless you configure a provider.**

## Demo mode (default, $0)

With no AI env vars set, every feature returns a deterministic sample
response generated locally from the student's own profile. Samples are
labelled in the content itself ("Demo mode — … not live AI"), in the API
metadata (`"demo": true`), and with a UI badge
("Demo mode — connect a provider for live AI"). Demo answers are never
presented as real AI output. Daily demo limit defaults to 100
successful generations per student (`AI_DEMO_DAILY_LIMIT`).

## Step 1 (recommended): apply migration 0006

`../supabase/migrations/0006_phase07_ai_engine.sql` is small and
additive. Paste the whole file into the Supabase **SQL editor** and run
it once. It adds:

- `mentor_sessions.mode` (which chat mode a conversation belongs to),
- `ai_usage_events.error_code`,
- the `record_ai_usage(...)` security-definer RPC used for metering
  (usage rows stamp `auth.uid()` server-side; clients cannot forge or
  meter another student's usage),
- the table grants the API needs.

**Until 0006 is applied, answers still work**: chat and all six tools
return results, session inserts fall back without `mode`, and metering
logs a server warning and continues. Verified live on 2026-12-31
against the current project: pre-0006 the `authenticated` role also
lacks grants on the mentor/usage tables, so **conversation persistence,
history listing and durable daily-quota counting only start working
after 0006** — the API returns a `warning` field instead of failing,
and the UI surfaces it. Treat 0006 as required before real students
use the mentor. The in-memory burst limit (below) still applies.

## Step 2 (optional): connect a live provider

Set these in `.env.local` (server-only — **never** prefix with
`NEXT_PUBLIC_`, never commit real keys):

```bash
AI_PROVIDER_BASE_URL=...   # OpenAI-compatible base URL (no /chat/completions suffix)
AI_PROVIDER_MODEL=...      # model id exactly as the provider lists it
AI_PROVIDER_API_KEY=...    # required except for localhost endpoints (Ollama)
AI_PROVIDER_NAME=...       # optional display name for usage/metadata
AI_DAILY_LIMIT=20          # live successful generations/student/day (Asia/Kolkata)
AI_DEMO_DAILY_LIMIT=100    # demo-mode daily limit
AI_RATE_LIMIT_PER_MINUTE=10
AI_TIMEOUT_MS=30000
```

Live mode activates only when base URL + model are set (plus a key for
non-local endpoints). Partial config stays in demo mode and logs a
warning — the app never guesses a provider.

### Option A: Ollama (local, free, no key)

1. Install Ollama and pull a model, e.g. `ollama pull llama3.1`
   (pick a model your machine can run; small models answer faster).
2. Make sure the local server is running (default `http://localhost:11434`).
3. Configure:

```bash
AI_PROVIDER_BASE_URL=http://localhost:11434/v1
AI_PROVIDER_MODEL=llama3.1
AI_PROVIDER_NAME=ollama-local
# AI_PROVIDER_API_KEY intentionally unset — local Ollama needs no key.
```

Note: this only works where the Next.js server can reach your Ollama
(same machine / private network). A deployed server cannot reach your
laptop's localhost.

### Option B: Groq

Groq's API is OpenAI-compatible at `https://api.groq.com/openai/v1`
(verified against Groq docs, 2026-12-31). Create a key in the Groq
console, then pick a current model id from their models page — model
catalogues rotate, so copy the id fresh instead of trusting examples:

```bash
AI_PROVIDER_BASE_URL=https://api.groq.com/openai/v1
AI_PROVIDER_MODEL=<current-model-id-from-groq-models-page>
AI_PROVIDER_API_KEY=<your-groq-key>
AI_PROVIDER_NAME=groq
```

### Option C: Gemini (OpenAI-compatibility layer) — recommended default

Google exposes an OpenAI-compatible endpoint at
`https://generativelanguage.googleapis.com/v1beta/openai/`
(Google documents this layer as beta). Use a Gemini API key from
Google AI Studio (free tier available; limits change — check Google's
current pricing/limits page).

**Live-verified 2026-12-31:** the project owner created a free Gemini
API key (held in Secure Vault) and the OpenAI-compatible endpoint was
tested directly with Bearer auth: `POST
https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
returned 200 with model **`gemini-3.5-flash-lite`**, which is therefore
the documented default below. Note `gemini-2.5-flash` returned 404 for
new users on that date — if a model id 404s, copy a current id from
Google AI Studio instead of guessing.

```bash
AI_PROVIDER_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_PROVIDER_MODEL=gemini-3.5-flash-lite
AI_PROVIDER_API_KEY=<your-gemini-key>
AI_PROVIDER_NAME=gemini
```

Important distinction: the key being live-verified does **not** by
itself switch the app to live mode. The vault-held key is not readable
or exportable by the app. The app enters live mode only when
`AI_PROVIDER_API_KEY` (with the base URL + model above) is set in the
**server environment** — your local `.env.local` or your deployment's
env settings, entered by you directly there. Never paste the key into
chat, source files, or any `NEXT_PUBLIC_` variable. Until then the app
stays in demo mode, exactly as designed.

### Option D: OpenRouter

OpenRouter is OpenAI-compatible at `https://openrouter.ai/api/v1`.
Model ids ending in `:free` are the free variants. As reported from
OpenRouter's limits documentation in December 2026, free models were
limited to 20 requests/minute and 50 requests/day (1,000/day after
buying ≥ $10 of credits) — **free tiers change often; check the
provider's current limits page before relying on any number**, here
and for every provider above. This doc deliberately does not promise
quotas for Groq/Gemini either.

```bash
AI_PROVIDER_BASE_URL=https://openrouter.ai/api/v1
AI_PROVIDER_MODEL=<model-id>:free
AI_PROVIDER_API_KEY=<your-openrouter-key>
AI_PROVIDER_NAME=openrouter
```

Any other OpenAI-compatible endpoint (including OpenAI itself) works
the same way: base URL + model + key.

## Quotas, rate limits, metering

- **Daily quota:** successful generations per student per Asia/Kolkata
  day, checked *before* the provider call. Defaults: 20 live / 100
  demo, env-configurable. Failed attempts are metered but do not
  consume quota.
- **Burst limit:** 10 requests/minute/student by default
  (`AI_RATE_LIMIT_PER_MINUTE`), in-memory per server instance. On
  serverless/multi-instance deployments this is approximate; the
  Postgres daily quota is the hard limit.
- **Metering:** every attempt (success / failed / quota-rejected)
  writes an `ai_usage_events` row via the 0006 RPC: feature, provider,
  model, token counts when the provider reports them, status, latency,
  error code. Prompts and responses are not logged.
- **Timeout/retry:** 30s default timeout (`AI_TIMEOUT_MS`), one retry
  with backoff on HTTP 429/5xx, then a friendly error. Provider error
  bodies are never echoed to students.

## Safety / honesty rules built into prompts

Facts-from-profile are separated from suggestions; the model is told to
never invent college statistics, placements, admissions cutoffs or
fees, to use uncertainty language, to cite only sources present in
context, and to never fabricate URLs. AI output is sanitised
(HTML/script stripped, 16k cap) and rendered with a markdown-lite
renderer that never uses `dangerouslySetInnerHTML` and never turns
AI-written URLs into links.

## Verify

```bash
node scripts/test-ai-provider.mjs   # unit: demo, prompts, mock provider, limits
npm run build && npm run start      # then, in another shell:
node scripts/test-ai.mjs            # live API: 10 features, persistence, isolation
```

`test-ai.mjs` creates fresh test users and reports a WARN (not a
failure) for usage-count increments until migration 0006 is applied.
