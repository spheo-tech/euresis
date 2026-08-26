# ADR-0001: Use Turso as the primary database

- **Status:** Accepted
- **Date:** 2026-08-26
- **Deciders:** Project owner
- **Supersedes:** none
- **Superseded by:** none

## Context

The platform is a job-search intelligence system whose data model is described in
the [README](../../README.md): users and profiles, companies, jobs and their
sources, job snapshots over time, scores, news, contacts, outreach, applications,
notifications, and automation history.

The workload has a specific shape:

- **Write-heavy background ingestion.** Collectors continuously pull jobs, news,
  and company data. Most writes come from workers, not from users.
- **Read-heavy personalized serving.** The dashboard, recommendation feed, and
  news feed are read paths that must feel instant.
- **Small per-user working set.** A single user's jobs, scores, and applications
  are a small slice of the whole dataset.
- **Bursty, scheduled load.** Cron-driven collectors spike, then go quiet.
- **Early stage.** No production traffic, no team to run infrastructure, and cost
  at zero-to-low usage matters more than cost at scale.

The README proposed PostgreSQL, but the stack was never finalized. This ADR
settles the database question.

## Decision

We will use **Turso** (managed libSQL, a SQLite fork) as the primary database for
all application data.

Specifically:

- SQL dialect is **SQLite/libSQL**, not PostgreSQL. Schemas, migrations, and
  queries are written against SQLite semantics.
- Access is over the **libSQL client** (HTTP/WebSocket protocol), not a
  Postgres wire-protocol driver.
- We start with a **single logical database** for all tenants. Turso's
  database-per-tenant model is available but is not adopted now; see
  *Revisit if* below.
- **Embedded replicas** are used where a service benefits from local-file read
  latency with background sync to the primary.

## Alternatives considered

### PostgreSQL (the README's original suggestion)

The default choice, and the strongest alternative. Mature, rich types (`jsonb`,
arrays, `tsvector` full-text search, `pgvector` for embeddings), real concurrent
writes, and every ORM supports it well. It lost on operational weight and cost at
this stage: it needs a managed instance running continuously, connection pooling
for serverless workers, and more setup before the first line of product code.
Its advantages are real but are advantages we do not need yet.

### MongoDB

Attractive for heterogeneous raw scraped payloads. Rejected because the core
domain is strongly relational — jobs to companies to sources to scores to
applications — and deduplication and scoring lean on joins and constraints.

### Plain SQLite on a single server

Same dialect, no service dependency, lowest possible latency. Rejected because it
ties us to one machine with local disk, and makes replication, backups, and
multiple workers our problem to solve.

### PlanetScale / MySQL

Comparable managed-serverless story. Rejected because it offers no clear
advantage over Postgres for us while carrying MySQL's weaker constraint and type
story, and because foreign keys have historically been awkward there.

## Consequences

### Positive

- **Very low operational overhead.** Managed service, no instance to size, patch,
  or babysit.
- **Cheap at low usage.** Generous free tier; cost tracks actual usage while the
  product has no users.
- **Fast reads at the edge.** Replicas and embedded replicas put reads close to
  the compute serving them.
- **Serverless-friendly.** HTTP-based protocol avoids the connection-pool
  exhaustion problem that Postgres has with many short-lived workers.
- **Trivial local development.** A local SQLite file is a faithful stand-in; tests
  can run against an in-memory database.
- **Branching.** Turso can branch a database, which is useful for testing
  migrations against production-shaped data.

### Negative

- **Single-writer model.** libSQL serializes writes. Concurrent collector workers
  will contend on write, and this is the primary scaling limit to watch.
- **Weaker type system.** No native `jsonb`, arrays, or enums. JSON is stored as
  `TEXT` and queried with SQLite's JSON functions; enums become `TEXT` with
  `CHECK` constraints.
- **No `pgvector`.** Semantic similarity for job deduplication and news relevance
  cannot lean on Postgres vector indexes. Turso has native vector support, but it
  is younger and less proven than `pgvector`.
- **Full-text search is FTS5**, not `tsvector`. Workable, but a different design
  with fewer ranking knobs.
- **Migration is not free.** Moving to Postgres later means a dialect translation,
  not a connection-string change.
- **Smaller ecosystem.** Fewer ORMs, fewer battle-tested patterns, and a smaller
  body of prior art to copy from than Postgres.
- **Weaker analytics story.** Trend detection and hiring-growth aggregation over
  large history are less comfortable than in Postgres.

### Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Write contention from parallel collectors | High | Batch writes per collector run in one transaction; keep transactions short; serialize ingestion through the queue rather than fanning out writers wildly |
| Vector search proves inadequate for dedup / relevance | Medium | Keep embedding storage behind a narrow interface so a dedicated vector store can be swapped in without touching domain code |
| Aggregation over `JobSnapshot` history gets slow | Medium | Precompute hiring metrics into a `CompanyMetric` rollup table via a scheduled worker instead of aggregating at read time |
| We outgrow libSQL and must move to Postgres | Low–Medium | Keep all database access behind a repository layer; avoid SQLite-specific SQL in domain code; keep migrations as plain, reviewable SQL |
| JSON-as-TEXT lets bad data in | Medium | Validate at the application boundary; add `CHECK (json_valid(col))` constraints |

## Revisit if

- Sustained write throughput from collectors starts hitting the single-writer
  ceiling and batching no longer absorbs it.
- Vector or full-text search quality becomes a product-limiting factor.
- Trend and analytics queries need window functions or aggregation performance
  that libSQL cannot deliver.
- We take on real multi-tenancy with isolation or per-tenant residency
  requirements, at which point Turso's database-per-tenant model deserves its own
  ADR.
