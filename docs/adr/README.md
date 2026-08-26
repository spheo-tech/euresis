# Architecture Decision Records

This folder records the significant technical decisions made for the platform:
what was decided, why, what was rejected, and what it costs us.

An ADR is written when a decision is hard to reverse, affects more than one part
of the system, or someone will otherwise ask "why is it like this?" in six months.

## Conventions

- One decision per file, named `NNNN-short-title.md` (zero-padded, sequential).
- Numbers are never reused, and accepted ADRs are never edited in place.
- To reverse a decision, write a new ADR that supersedes the old one, and set the
  old one's status to `Superseded by ADR-NNNN`.
- Copy [`template.md`](template.md) to start a new one.

## Status values

| Status | Meaning |
| --- | --- |
| Proposed | Under discussion, not yet binding |
| Accepted | Decided; build against this |
| Superseded | Replaced by a later ADR (linked) |
| Deprecated | No longer applies, with no direct replacement |

## Index

| ADR | Title | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-use-turso-as-primary-database.md) | Use Turso as the primary database | Accepted | 2026-08-26 |
| [0002](0002-free-tier-only-constraint.md) | Run entirely on free-tier services | Accepted | 2026-08-26 |
| [0003](0003-backend-framework-hono-on-cloudflare-workers.md) | Use Hono on Cloudflare Workers as the backend | Accepted | 2026-08-26 |
| [0004](0004-frontend-react-router-v8.md) | Use React Router v8, Tailwind, and react-query-kit for the frontend | Accepted | 2026-08-26 |
| [0005](0005-ai-provider-strategy.md) | AI provider strategy — Groq primary, Workers AI for embeddings | Accepted | 2026-08-26 |

## Still open

Decisions we know we need but have not made yet:

- ORM / database access layer (or hand-written SQL)
- Auth provider
- Job source strategy: which ATS platforms and feeds we collect from first
- Observability on a free tier

ADR-0003 settles the queue and scheduling questions as a consequence of the
hosting choice: Cloudflare Queues and Cron Triggers, driven by a single dispatcher.
