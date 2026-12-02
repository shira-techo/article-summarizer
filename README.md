# Article summarizer

Paste a URL → the server fetches the page, Gemini summarizes it, the result is saved in Supabase Postgres, and the page lists every saved summary.

**Live:** https://article-summarizer-swart.vercel.app

Stack: Next.js 16 (App Router) on Vercel · Supabase Postgres · Gemini API (free tier). No API key ever reaches the browser.

## Architecture

```
Browser ──POST form──▶ /api/summarize (Vercel serverless function)
                         1. validate URL (http/https, no internal hosts)
                         2. fetch the page (10s timeout, 2 MB cap) → strip HTML to text
                         3. Gemini generateContent → summary          ◀── LLM call happens here, server only
                         4. INSERT into Supabase `summaries`
                       ◀── 303 redirect to /
Browser ──GET /──────▶ page.tsx (server component, rendered per request)
                         SELECT latest 100 from `summaries` → HTML
```

- **State** lives only in Supabase (`summaries` table). The app servers are stateless.
- **Server:** everything — fetching, LLM, database. **Client:** a plain HTML form plus a tiny button component that shows "Summarizing…". The page works with JavaScript turned off.
- **Secrets:** `SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` are server env vars (no `NEXT_PUBLIC_` prefix), set in Vercel. The table has Row Level Security on with no policies, so the public anon key can't read or write it even if leaked; only the server's secret key can.
- No webhooks, queues or cron today: the work is synchronous inside one request.

## At 100x the traffic

1. **Make summarizing async.** The POST inserts a `pending` row and returns at once; a queue (e.g. Supabase Queues / pgmq, or Vercel Queues) feeds a worker that fetches + summarizes and updates the row. The page polls or uses Supabase Realtime. Today one slow site holds a function open for up to a minute.
2. **Dedupe and cache:** a unique index on a normalized URL, so a link summarized once is served from the database instead of calling the LLM again.
3. **Rate limits on both sides:** per-IP limits on the POST (abuse = LLM bill), and retry with backoff on the LLM's 429s; move off the free tier, which also stops prompts being used for training.
4. **Paginate the list** instead of reading 100 rows on every view, and cache the list for a few seconds.
5. **Harden fetching:** resolve DNS and block private IPs after redirects (full SSRF protection), use a real readability parser, and handle PDFs and JS-only pages.
6. **Observability:** structured logs + an error tracker, and events (submitted / succeeded / failed, latency, tokens) in PostHog.

## Run locally

Create `.env.local` with:

```
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SECRET_KEY=...
GEMINI_API_KEY=...
# optional, defaults to gemini-3.5-flash-lite
GEMINI_MODEL=
```

Create the table with [`supabase/schema.sql`](supabase/schema.sql), then:

```
npm install
npm run dev
```

## How it was set up from Claude Code

Built in Claude Code with the official remote MCP servers for Supabase and Vercel, added once and signed in with OAuth through `/mcp`:

```
claude mcp add --scope user --transport http supabase https://mcp.supabase.com/mcp
claude mcp add --scope user --transport http vercel https://mcp.vercel.com
```

What Claude Code did through them, without opening either dashboard for setup:

- **Supabase MCP:** `create_project` (free tier, eu-central-1) → `apply_migration` with [`supabase/schema.sql`](supabase/schema.sql) → `get_project_url` → `get_advisors` (security check: the only note is the intended "RLS on, no policies").
- **Vercel MCP:** `create_git_project` to link this repo (every push to `main` deploys) → `create_project_env` for the non-secret vars → `create_deployment` to production in `fra1`, next to the database → `get_deployment` to watch the build.
- When the first live test returned a Gemini "model retired" error, the fix was an env var (`GEMINI_MODEL`) plus a redeploy, both through the Vercel MCP.

The two secrets (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`) were pasted into Vercel by hand, on purpose, so they never passed through the AI chat.
