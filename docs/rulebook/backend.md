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

## File naming (non-negotiable)

**Every file in `server/` is named in `kebab-case`**, the same rule the
[web rulebook](frontend.md#file-naming-non-negotiable) states and for the same
reason: Linux and CI distinguish `Foo.ts` from `foo.ts` where Windows and macOS
do not, so a casing-only rename breaks the build somewhere nobody is looking.

Exports keep their conventional casing — a type is `PascalCase`, a function
`camelCase`, a constant `SCREAMING_SNAKE`. Only the filename and the directory
are kebab-case.

---

## Types, schemas, and code are separate (non-negotiable)

The same segregation the [web rulebook](frontend.md#application) requires, and
for the same reason: a type declared beside the function that happens to use it
first is a type the next caller cannot find, so the next caller writes it again.

- **Types live in `src/types/`**, grouped by domain — one file per domain
  (`job.ts`, `user.ts`, `application.ts`, `resume.ts`), not one per consumer.
  A repository, a route, a worker, and a collector that all talk about a job
  import the *same* `Job`.
- **Zod schemas live in `src/schemas/`**, grouped the same way, and never in
  `lib/`. A schema is runtime code that emits a validator; a type is a
  declaration that vanishes at build time. They are different things with
  different lifetimes, so they do not share a file.
- **Infer, never restate.** A shape that a schema already describes is obtained
  with `z.infer`, and a shape derived from another is built with `Pick`, `Omit`,
  and `Partial`. Two hand-written definitions of one shape will disagree, and the
  disagreement will surface as a bug in production rather than a type error.
- **`domain/` imports types, never schemas.** Domain logic operates on shapes; it
  does not validate. Validation happens at the boundary that admits the data —
  a route, a queue consumer, a collector — and the parsed result is handed
  inward. A domain function importing from `schemas/` means a boundary was
  missed.

---

## Rows never leave the repository (non-negotiable)

A database row is a driver detail: snake_case columns, integers standing in for
booleans, JSON kept as `TEXT` because SQLite has no `jsonb` (ADR-0001). None of
that is allowed to escape.

- **A `*Row` type is private to its repository module.** It is not exported, not
  imported by a route, a worker, or a collector, and never named in a response.
- **Repositories return domain types.** The row → domain mapping (`is_remote === 1`
  to `isRemote`, `parseJsonColumn` to a real array, `company_name` to
  `companyName`) happens in the repository, once, next to the query that produced
  the row. A route that writes `row.company_name` is doing the repository's job
  in the wrong layer, and it will drift the moment a second route needs the same
  shape.
- **`parseJsonColumn` and the rest of `db/client` are repository-only imports.**
  A route importing from `db/` — beyond `createDb` to obtain a handle — is
  reaching past a layer.
- **Serialization is not mapping.** A route may pick fields for a response; it
  may not translate storage encodings into meaning.

---

## Layers, precisely

`routes → domain → repositories` is one-directional and has no shortcuts, and
two more edges matter:

- **Routes never import from `workers/`.** A worker is a queue consumer: it
  unwraps a message, calls the same logic a route would, and records the result.
  When a route and a worker need to do the same thing, that thing belongs in
  `domain/` (if it is pure) or in a repository (if it is persistence), and both
  call it. A route importing a worker couples the HTTP surface to the queue.
- **Collectors never import from `repositories/`.** A collector's output is a
  normalized job shape from `types/`, not a repository's insert argument. It
  fetches, parses, normalizes, and returns; persisting the result is the caller's
  concern.

---

## Global

- **One file = one responsibility.** Don't mix routing, business logic, SQL, and types in one file.
- **Layers are one-directional.** `routes → domain → repositories`. Never the reverse, and never a shortcut.
  - `routes/` — HTTP only: parse, validate, call a domain function, shape a response. No business logic. No SQL. Ever.
  - `domain/` — business logic as plain functions. **Imports neither Hono nor Cloudflare types.** This is a lint-enforced rule, not a preference.
  - `repositories/` — every database call in the codebase. Returns domain types, never raw driver rows.
  - `workers/` — queue consumers and the cron dispatcher. Thin, like routes: unwrap the message, call domain, record the result.
  - `services/` — work that spans repositories and domain and is needed by more than one caller (a route *and* a queue consumer). Knows nothing about HTTP or queue messages.
  - `collectors/` — one module per job source, all behind the same interface.
  - `lib/` — cross-cutting only: errors, HTTP, quota accounting, logging. Not a home for schemas or types.
  - `types/` — every shared type, grouped by domain.
  - `schemas/` — every Zod schema, grouped by domain.
- **`domain/` is framework-free and platform-free.** If a domain function imports `hono`, `@cloudflare/workers-types`, or `@libsql/client`, that is a bug. This is what makes the logic testable without a Worker and portable if ADR-0003 is ever reversed.
- **Everything is TypeScript strict.** No `any`. `unknown` plus a Zod parse at every boundary.
- **Imports use the `@/` alias**, never a relative path that climbs (`../../lib/errors`). `@/lib/errors` reads the same from every file and survives a move. Within one module, a sibling import is still written `@/`-absolute for consistency.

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
