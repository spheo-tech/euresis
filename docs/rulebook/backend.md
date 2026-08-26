# Server Rulebook

Rules for `server/`, the API and automation engine (Hono, TypeScript, Cloudflare Workers, Turso — see [ADR-0003](../adr/0003-backend-framework-hono-on-cloudflare-workers.md)). These exist so both humans and AI agents can navigate the codebase by convention alone.

Hono is a router, not an architecture. NestJS would have enforced structure for us; Hono will not. Everything here is therefore enforced by review and lint rather than by the framework, which makes it more important to follow, not less.

---

## No comments (non-negotiable)

Identical to the [web rulebook](frontend.md#no-comments-non-negotiable), and it applies here in full — routes, workers, collectors, migrations, and `wrangler.toml` included.

Allowed, and only these:

| Allowed | Example |
|---|---|
| Actionable markers | `// TODO: …`, `// FIXME: …`, `// HACK: …` |
| Tooling directives | `// eslint-disable-next-line …`, `// @ts-expect-error …` |

One backend-specific note: the temptation to explain a non-obvious external API quirk in a comment is strong and still not allowed. That knowledge goes in the collector's entry in [CLAUDE.md](../../CLAUDE.md) or in an [ADR](../adr/) — a named function like `greenhouseReturnsStaleUpdatedAt()` carries it better than prose anyway.

---

## Global

- **One file = one responsibility.** Don't mix routing, business logic, SQL, and types in one file.
- **Layers are one-directional.** `routes → domain → repositories`. Never the reverse, and never a shortcut.
  - `routes/` — HTTP only: parse, validate, call a domain function, shape a response. No business logic. No SQL. Ever.
  - `domain/` — business logic as plain functions. **Imports neither Hono nor Cloudflare types.** This is a lint-enforced rule, not a preference.
  - `repositories/` — every database call in the codebase. Returns domain types, never raw driver rows.
  - `workers/` — queue consumers and the cron dispatcher. Thin, like routes: unwrap the message, call domain, record the result.
  - `collectors/` — one module per job source, all behind the same interface.
  - `lib/` — cross-cutting only: errors, validation helpers, quota accounting, logging.
- **`domain/` is framework-free and platform-free.** If a domain function imports `hono`, `@cloudflare/workers-types`, or `@libsql/client`, that is a bug. This is what makes the logic testable without a Worker and portable if ADR-0003 is ever reversed.
- **Everything is TypeScript strict.** No `any`. `unknown` plus a Zod parse at every boundary.

---

## Reusability (non-negotiable)

The [web rulebook's reusability section](frontend.md#reusability-non-negotiable) applies here in full — search before you write, second occurrence gets extracted, extend rather than clone, leave no duplicate behind, and the one exception for things that merely resemble each other.

What those rules look like on the server:

- **Collectors share an interface, never a copy.** Adding a source means implementing `JobCollector`, not copying `greenhouse.ts` to `lever.ts` and editing the URLs. Pagination, retry, checkpointing, and error handling live in the shared runner — a collector supplies only what is genuinely source-specific: how to build the request, and how to map the response to a normalized job.
- **Repeated SQL becomes a repository function.** The same query written in two places will drift. One query, one named function, imported.
- **Repeated validation becomes a shared schema.** Zod schemas live where both the API and the workers can import them, and where the frontend can too. A shape defined twice will disagree eventually.
- **Types are composed, not retyped** — `Pick`, `Omit`, `z.infer` from the source of truth.
- **Constants declared once.** Queue names, source identifiers, status values, cron cadences, quota ceilings. Never a string literal repeated across files.
- **Error types are shared.** One error taxonomy in `lib/errors.ts`, used by every layer.

---

## The platform constraints are rules, not trivia

These come from [ADR-0002](../adr/0002-free-tier-only-constraint.md) and [ADR-0003](../adr/0003-backend-framework-hono-on-cloudflare-workers.md). Code that ignores them passes review locally and fails in production.

- **10 ms CPU per invocation.** CPU only — awaiting network I/O does not count, so I/O-bound work is fine. Heavy synchronous work is not: parsing hundreds of records, computing similarity across a large set, or scoring a big batch in one pass will exceed it. Process in bounded batches and checkpoint.
- **50 subrequests per invocation.** One invocation handles **one page**, not a full sync. Persist a cursor and let the next invocation continue.
- **5 cron triggers per account.** Never add a cron trigger for a new collector. The single dispatcher reads the schedule table and decides what is due — new sources are rows, not triggers.
- **Queue retention is 24 hours.** The queue is transport, never the source of truth. Every queued unit of work has a database row with a status, and the reconciliation job re-enqueues anything stalled.
- **Work is resumable or it is wrong.** Any unit of work that cannot finish in one invocation must persist its progress. Restarting from the beginning on the next run is a bug.
- **Quotas are accounted, not assumed.** Anything consuming a metered resource (queue ops, AI tokens, external API calls) records usage and checks the budget before spending. Exceeding a ceiling degrades behaviour; it does not throw and lose the work.

---

## Application

- **API calls (outbound):** every external HTTP call goes through the shared fetch wrapper in `lib/` — timeout, retry with backoff, and subrequest accounting in one place. Never a bare `fetch()` in a collector.
- **Database access:** only in `repositories/`. Parameterized queries only; never string-interpolate a value into SQL. Batch writes from one collector run into a single transaction — libSQL has a single-writer model (ADR-0001) and concurrent writers contend.
- **JSON columns:** Turso has no `jsonb`. JSON is `TEXT`, guarded with `CHECK (json_valid(col))`, and parsed through a Zod schema on read. Never trust a stored blob's shape.
- **Validation:** Zod at every boundary — request bodies, query params, queue message payloads, and **every external API response**. A source that changes its shape must fail loudly at the parse, not silently produce malformed jobs.
- **Handlers are thin:** validate → call domain → map to response. A route handler longer than a screen is doing something that belongs in `domain/`.
- **File size cap:** no file exceeds **150 lines**, same as the web rulebook. A collector past that is mixing fetching, parsing, and normalization — split them.
- **Idempotency:** every worker must tolerate running twice on the same input. Queue delivery is at-least-once, and retries are normal. Upsert on a natural key; never blind-insert.
- **Errors:** typed errors from `lib/errors.ts`, distinguishing retryable (network, rate limit, timeout) from terminal (malformed data, unknown source). Only retryable errors are retried; terminal ones go to the dead-letter table with their payload. Never swallow an error silently, and never catch-and-continue without recording it.
- **Logging:** structured objects, never string concatenation. Every background invocation logs job id, worker, duration, status, and retry count — the observability fields the README calls for.
- **Secrets:** Wrangler secrets and `env` bindings only. Never a literal token in source, never in `wrangler.toml`, never in a log line.
- **Time:** always UTC, always ISO-8601 strings in the database. Cron runs in UTC and comparisons across sources depend on it.
- **Migrations:** plain, reviewable, forward-only SQL files, numbered and immutable once applied. No ORM-generated migrations that nobody reads.
- **Testing:** `domain/` is pure and gets unit tests with no Worker and no network. Collectors are tested against captured fixture responses, not the live API.
