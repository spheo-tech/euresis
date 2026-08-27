# Technology Stack

The stack for the platform, and the reasoning behind it in one place. Each choice
links to the ADR that decided it — this document says *what* we use; the ADRs say
*why*, and what we gave up.

The overriding constraint is [ADR-0002](adr/0002-free-tier-only-constraint.md):
**the platform runs at zero recurring cost.** Every entry below sits inside a free
tier, and several choices that would otherwise be obvious were rejected for that
reason alone.

---

## At a glance

| Layer | Choice | Decided in |
| --- | --- | --- |
| Language | TypeScript (strict) | — |
| Frontend framework | React Router v8 (framework mode) | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Styling | Tailwind CSS | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Server state | TanStack Query via `react-query-kit` | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Client state | Local state / URL params, Zustand only when global | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Forms | React Hook Form + Zod | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Animation | Framer Motion | [ADR-0004](adr/0004-frontend-react-router-v8.md) |
| Backend framework | Hono | [ADR-0003](adr/0003-backend-framework-hono-on-cloudflare-workers.md) |
| Runtime / hosting | Cloudflare Workers | [ADR-0003](adr/0003-backend-framework-hono-on-cloudflare-workers.md) |
| Database | Turso (libSQL) | [ADR-0001](adr/0001-use-turso-as-primary-database.md) |
| Queue | Cloudflare Queues | [ADR-0003](adr/0003-backend-framework-hono-on-cloudflare-workers.md) |
| Scheduling | Cloudflare Cron Triggers, single dispatcher | [ADR-0002](adr/0002-free-tier-only-constraint.md) |
| Validation | Zod, shared front and back | [ADR-0003](adr/0003-backend-framework-hono-on-cloudflare-workers.md) |
| AI — generation | Groq (Llama 3.3 70B) | [ADR-0005](adr/0005-ai-provider-strategy.md) |
| AI — embeddings | Cloudflare Workers AI (`bge-m3`) | [ADR-0005](adr/0005-ai-provider-strategy.md) |
| Auth | Not yet decided | — |

---

## Frontend

**React Router v8** in framework mode, replacing the README's original
Next.js suggestion. v8 is ESM-only and requires Node 22+, React 19.2+, and
Vite 7+.

- **Tailwind CSS** for styling, with design tokens declared once in `app.css`
  under `@theme`. Roles are named (`text-primary`, `text-secondary`,
  `bg-background`), never hardcoded hex values.
- **`react-query-kit`** wraps TanStack Query so every endpoint is a typed
  `createQuery` / `createMutation` factory. Components never call raw `useQuery`.
- **React Hook Form + Zod** for all forms, sharing schemas with the backend.
- **Framer Motion** for transitions.
- **Zustand** only for genuinely global state; local state and URL params first.

Conventions are binding and live in the [web rulebook](rulebook/frontend.md).

## Backend

**Hono on Cloudflare Workers.** One Worker exports three entry points:

| Entry point | Purpose |
| --- | --- |
| `fetch` | The user-facing HTTP API |
| `scheduled` | The cron dispatcher that decides which collectors are due |
| `queue` | The consumer that processes background work |

Business logic lives in `domain/` as plain framework-free functions; database
access is confined to `repositories/`. Conventions are binding and live in the
[server rulebook](rulebook/backend.md).

NestJS was the README's suggestion and was rejected: it is built around a
long-lived process with a DI container constructed at boot, which is a cost paid
on every serverless cold start.

## Data

**Turso**, managed libSQL — a SQLite fork reached over HTTP, which suits a runtime
with no connection pool.

The dialect is SQLite, not PostgreSQL, and that has consequences worth knowing
before writing a schema: no `jsonb`, no arrays, no native enums, no `pgvector`,
FTS5 instead of `tsvector`, and a single-writer model. See
[ADR-0001](adr/0001-use-turso-as-primary-database.md) for how each is handled.

## Background processing

Free tiers do not permit always-on workers, so the architecture is built around
short, resumable invocations:

- **Cloudflare Cron Triggers** — capped at 5 per account, so a *single*
  dispatcher reads a schedule table and decides what is due. Adding a collector
  never means adding a trigger.
- **Cloudflare Queues** — free since February 2026: 10,000 operations/day with
  24-hour retention. Because retention is short, every queued unit of work also
  has a database row with a status, and a reconciliation job re-enqueues anything
  stalled.
- **Checkpointing** — a collector that cannot finish inside its budget persists a
  cursor and resumes on the next invocation.

### The limits that shaped the design

| Limit | Value | Consequence |
| --- | --- | --- |
| CPU per invocation | 10 ms | CPU only — awaiting network I/O does not count, so I/O-bound collectors fit; heavy parsing must be batched |
| Cron wall clock | 15 min | Ample for I/O-bound work |
| Cron triggers | 5 per account | Forces the single-dispatcher pattern |
| Subrequests | 50 per invocation | One invocation handles one *page*, not a full sync |
| Queue ops | 10k/day | Queue depth must be budgeted |
| Queue retention | 24 h | Database is the source of truth, not the queue |

---

## AI

Split by workload, because no single free tier covers both
([ADR-0005](adr/0005-ai-provider-strategy.md)):

| Workload | Provider | Model | Free allowance |
| --- | --- | --- | --- |
| Generation, classification | **Groq** | Llama 3.3 70B (Meta) | ~1,000 req/day |
| Embeddings | **Cloudflare Workers AI** | `bge-m3` (BAAI) | ~1,850 req/day within the shared pool |
| Overflow, public content only | **Google Gemini** | 2.5 Flash-Lite | ~1,000 req/day |

All three are provider-hosted, so the AI layer adds **no infrastructure of ours** —
no GPU, no weights, no inference server, and nothing to the dollar cost. No
Anthropic or OpenAI model is used; neither has a free API tier, so both are ruled
out by ADR-0002.

It does spend two Cloudflare budgets, though: Groq and Gemini are outbound calls
and each consumes one of the 50 subrequests per invocation, while Workers AI is
reached by a binding (no subrequest) but draws Neurons from the same Cloudflare
account as our compute.

Two facts drove this:

- **Workers AI cannot do generation at our budget.** Its 10,000 daily Neurons buy
  roughly **38** small-model generations — but roughly **1,850** embeddings. It
  earns its place on embeddings alone.
- **Gemini's free tier trains on submitted prompts** and permits human review.
  Since the platform handles résumés and salary expectations, Groq — which does
  not train on user data on any tier — is the default. Gemini is used only for
  content that was already public.

AI is rationed by architecture, not by intention: deterministic code first, model
calls only past a pre-filter, embeddings preferred over generation, cached by
content hash, batched, and checked against a budget counter that degrades rather
than fails.

## Still undecided

- **Auth provider.**
- **Database access layer** — an ORM with libSQL support, or hand-written SQL.
- **Observability** within free-tier constraints.

## Rejected, and why

| Rejected | In favour of | Reason |
| --- | --- | --- |
| PostgreSQL | Turso | Needs a continuously running managed instance; connection pooling is awkward for serverless workers |
| NestJS | Hono | Boot-time DI container is re-paid on every cold start; bundle size unsuited to edge runtimes |
| Next.js on Vercel Hobby | React Router + Hono | Hobby **rejects any cron firing more than once per day at deploy time**, which is fatal for continuous discovery |
| Elysia on Bun | Hono | Tied to the Bun runtime, which Cloudflare Workers does not run |
| Express/Fastify on a free container | Hono on Workers | Free container tiers sleep on idle, so scheduled collectors do not run |
| MongoDB | Turso | The domain is strongly relational; dedup and scoring rely on joins and constraints |
| Redis + BullMQ | Cloudflare Queues | BullMQ needs a long-lived worker process; Queues is free and needs none |
