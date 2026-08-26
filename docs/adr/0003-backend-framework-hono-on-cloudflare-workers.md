# ADR-0003: Use Hono on Cloudflare Workers as the backend

- **Status:** Accepted
- **Date:** 2026-08-26
- **Deciders:** Project owner
- **Supersedes:** none
- **Superseded by:** none

## Context

The README suggested NestJS. That suggestion predates two decisions that now
constrain the choice:

- [ADR-0002](0002-free-tier-only-constraint.md): the platform must run at zero
  cost, which rules out always-on processes.
- [ADR-0001](0001-use-turso-as-primary-database.md): the database is Turso, which
  is reached over HTTP rather than a stateful TCP connection pool.

The backend must therefore:

- Run in a serverless/edge environment with fast cold starts, since there is no
  always-on host on a free tier.
- Handle both the user-facing API and the scheduled/queued background work that
  makes up most of the system.
- Do I/O-bound collection work within a **10 ms CPU** budget per invocation.
- Talk to Turso over HTTP, which suits a runtime without persistent sockets.
- Be maintainable by one developer.

### Why NestJS no longer fits

NestJS is a good framework, and in a paid, always-on, container-hosted world it
would be a defensible pick for a system with this many modules. Under ADR-0002 it
is the wrong tool:

- It is built around a long-lived process with a DI container constructed at
  boot. That startup cost is paid on **every cold start** in serverless.
- Its bundle size and reliance on `reflect-metadata` and decorators fit poorly
  with edge runtimes and Workers' size limits.
- Its strongest features — DI, modules, guards, interceptors — pay off most with
  a large team enforcing consistency. With one developer they are mostly overhead.

## Decision

We will use **Hono** as the backend framework, deployed to **Cloudflare Workers**,
with TypeScript throughout.

The concrete stack:

| Concern | Choice |
| --- | --- |
| HTTP framework | Hono |
| Runtime / hosting | Cloudflare Workers (free plan) |
| Language | TypeScript, strict mode |
| Validation | Zod, shared between API and workers |
| Database | Turso via `@libsql/client` (ADR-0001) |
| Queue | Cloudflare Queues (free plan: 10k ops/day) |
| Scheduling | Cloudflare Cron Triggers, one dispatcher (ADR-0002, rule 3) |
| Local dev | Wrangler + local SQLite file |

### Structure

Hono is a router, not an architecture, so the architecture is ours to impose.
We keep the parts of NestJS's discipline that are worth having, without its
runtime cost:

```
src/
  routes/       Hono routers - HTTP only, no business logic
  domain/       Business logic as plain functions, framework-free
  repositories/ All database access (the ADR-0001 portability seam)
  workers/      Queue consumers and the cron dispatcher
  collectors/   One module per job source, behind a shared interface
  lib/          Cross-cutting: validation, errors, quota accounting
```

The rule that matters: **`domain/` imports neither Hono nor Cloudflare types.**
Business logic stays testable and portable, so that if the hosting decision is
ever reversed, the router and the entry points change but the logic does not.

### One Worker, three entry points

A single Worker exports `fetch` (the API), `scheduled` (the cron dispatcher), and
`queue` (the consumer). This shares code and stays within the free plan's limits
rather than spreading work across multiple Workers and quotas.

## Alternatives considered

### NestJS (the README's suggestion)

Covered above. Best-in-class structure for large teams on always-on
infrastructure; a poor match for cold starts, edge runtimes, and a solo developer
under a zero-cost constraint.

### Next.js API routes / Route Handlers on Vercel Hobby

Tempting because it would collapse frontend and backend into one deployment.
Rejected on the background-work requirement: Vercel's Hobby plan **rejects any
cron expression that fires more than once per day at deploy time**, which is fatal
for a platform whose core loop is continuous discovery. Function timeouts are also
short. Next.js remains a candidate for the *frontend*, which is a separate ADR.

### Elysia on Bun

Fastest of the three in benchmarks and excellent type inference, but tied to the
Bun runtime, which Cloudflare Workers does not run. Choosing Elysia would mean
finding always-on Bun hosting, which ADR-0002 rules out. Revisit only if hosting
moves to a paid VM.

### Fastify or Express on a free container host

Familiar and unconstrained by edge limits, but free container tiers sleep on idle,
so the first request after a quiet period is slow and — worse for us — scheduled
collectors do not run while the instance is asleep. That breaks the core loop.

### Encore.ts

Attractive infrastructure-as-code model with strong typing, but it is opinionated
about its own deployment story and a heavier commitment than a solo zero-cost
project should make to a young platform.

## Consequences

### Positive

- **Fits the free tier as a system, not just as a host.** API, cron, and queue all
  live on one provider's free plan, so there is one set of quotas to watch
  (ADR-0002, rule 7).
- **Near-zero cold starts.** Hono is small (<14 kB) and Workers start fast, so the
  API feels responsive without a warm instance.
- **I/O-bound work fits the CPU budget.** Collectors spend their time awaiting
  network calls, which does not count against the 10 ms CPU limit.
- **Turso over HTTP pairs naturally** with a runtime that has no connection pool.
- **Portable by construction.** Hono runs on Node, Deno, Bun, and Workers, so a
  hosting change is not a framework rewrite.
- **Strong Zod story**, giving one validation layer shared by routes and workers.

### Negative

- **We give up NestJS's structure**, and must impose our own conventions by
  discipline rather than by framework enforcement.
- **The 10 ms CPU limit is real** and will eventually be hit by a heavy parser or
  a large scoring batch. Work must be chunked deliberately.
- **50 subrequests per invocation** caps how many external calls one collector run
  can make, which forces pagination across invocations.
- **5 cron triggers per account** is why the dispatcher pattern is mandatory
  rather than optional.
- **Queue retention is 24 hours** on the free plan, so a failure left unattended
  for a day loses messages. Failed work must be recorded in the database, not left
  to the queue alone.
- **Smaller ecosystem than Express or NestJS**, with fewer ready-made integrations.
- **Edge runtime is not Node.** Native modules and many Node-only libraries are
  unavailable, which constrains library choice — HTML parsing especially.

### Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| CPU limit exceeded while parsing large source responses | High | Parse in bounded batches; checkpoint and continue next invocation; prefer JSON APIs over HTML parsing |
| Subrequest cap truncates a collector run | Medium | Persist a pagination cursor per source; treat one invocation as one page, not one full sync |
| Queue messages lost after 24 h retention | Medium | Every queued unit of work also has a database row with a status; a reconciliation job re-enqueues stalled rows |
| Node-only library needed and unavailable at the edge | Medium | Check runtime compatibility before adopting any dependency; keep collectors behind a shared interface so one can run elsewhere if it must |
| Structure decays without framework enforcement | Medium | The `domain/` import rule is enforced by lint, not by convention alone |
| Vendor lock-in to Cloudflare primitives | Medium | Access Queues/KV through thin adapters, the same way ADR-0001 treats the database |

## Revisit if

- A budget appears, which would reopen always-on hosting and make Elysia on Bun
  or NestJS on a VM viable again.
- CPU or subrequest limits are hit routinely despite chunking, indicating the
  workload no longer fits an edge runtime.
- Collection requires a headless browser, which cannot run on Workers and would
  need a separate execution environment regardless of framework.
