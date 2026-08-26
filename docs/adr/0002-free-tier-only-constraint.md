# ADR-0002: Run entirely on free-tier services

- **Status:** Accepted
- **Date:** 2026-08-26
- **Deciders:** Project owner
- **Supersedes:** none
- **Superseded by:** none

## Context

The platform is a personal project with no budget. Every service it depends on
must have a free tier that covers expected usage, and the system must keep
working — not merely stay deployable — while spending nothing.

This is not a soft preference. It is the hardest constraint in the project, and
it outranks familiarity, ecosystem size, and architectural elegance. It therefore
belongs in an ADR of its own, because every later technology decision inherits it.

The README describes an architecture that is expensive by default: continuous
collectors, always-on queue workers, AI analysis on every discovered job, and
scheduled jobs as frequent as every five minutes. Free tiers do not support that
shape of system as written.

### What free tiers actually constrain

Investigated 2026-08-26:

| Constraint | Reality on free tier |
| --- | --- |
| Always-on processes | Effectively unavailable. Free VMs either do not exist or sleep on idle |
| Cron frequency | Vercel Hobby rejects any schedule firing more than once per day at deploy time |
| Cron count | Cloudflare allows 5 Cron Triggers per account |
| CPU per invocation | Cloudflare free: 10 ms **CPU** — but network waiting does not count |
| Wall clock | Cloudflare Cron Triggers: 15 minutes; Vercel Hobby functions: far shorter |
| Outbound calls | Cloudflare free: 50 subrequests per invocation |
| Queue throughput | Cloudflare Queues free: 10,000 operations/day, 24-hour retention |
| Redis | Upstash free: 500K commands/month, 256 MB |
| AI inference | The genuinely scarce resource; paid per token nearly everywhere |

The two that most affect design are the **10 ms CPU limit** (which is CPU, not
wall clock — I/O-bound collectors are fine, heavy parsing is not) and the
**5 cron triggers per account** (which forbids a separate schedule per collector).

## Decision

We will build the platform so that it runs at **zero recurring cost**, and we
will treat that as a design constraint rather than a deployment detail.

Rules that follow from it, binding on all later ADRs:

1. **No always-on processes.** Every unit of work must be startable by an event
   or a schedule and must finish within one invocation, or checkpoint its
   progress and resume on the next one.
2. **Work must be resumable.** Any collector or worker that cannot finish inside
   its time budget must persist a cursor and continue where it left off, rather
   than restarting or failing.
3. **One dispatcher, not many crons.** Because cron triggers are capped, a single
   frequent trigger reads a schedule table from the database and decides what is
   due. Adding a new collector must not require a new cron trigger.
4. **Prefer I/O-bound work to CPU-bound work** in edge invocations. Heavy parsing
   is batched, deferred, or moved to a queue consumer.
5. **AI is rationed, not ambient.** The README implies AI on every job. Instead,
   deterministic code does the bulk work, and AI is spent only where it changes a
   user-visible outcome. AI usage must be budgeted and cached.
6. **Every dependency must degrade, not die.** Exceeding a free quota must
   downgrade behaviour (slower discovery, fewer AI calls) rather than break the
   product.
7. **Prefer one vendor's integrated free tier** over assembling many free tiers,
   to reduce the number of independent quotas that can be exhausted.

### Deliberately accepted reductions in scope

Being honest about what "free" costs us, relative to the README:

- Discovery latency moves from *minutes* to *tens of minutes*. A job posted now
  may be seen in the next dispatcher window, not immediately.
- The README's "every 5 minutes" schedule is not achievable across many sources
  simultaneously; sources are polled in rotation, with priority sources more often.
- AI analysis is not applied to every discovered job. It is applied to jobs that
  pass a cheap deterministic pre-filter.
- Deep scraping of arbitrary career pages with a headless browser is out of scope
  on free infrastructure. Structured ATS APIs and feeds are the primary sources.

## Alternatives considered

### Accept a small monthly cost (~$5–20)

A single small VPS or a paid Postgres would remove most of these constraints and
allow the README's architecture as written. Rejected because the project owner
has stated the application must run for free. This is the stated requirement, not
a tradeoff to be optimised away.

### Free tier now, migrate to paid later if it succeeds

Effectively what we are doing — but the migration is only cheap if the code does
not assume free-tier limits everywhere. Hence rules 1 and 2 above: resumable,
event-driven work is also the shape that scales up if we ever pay for capacity.

### Run it on the owner's own machine

Zero marginal cost and no quotas. Rejected as the primary target because it is not
continuously online, but it remains a valid fallback for heavy backfills, which
can be run locally and written to the same database.

## Consequences

### Positive

- Zero cost, indefinitely, which is the requirement.
- Forces a genuinely event-driven, resumable design — the same properties that
  make a system reliable and horizontally scalable later.
- Forces discipline about AI spend, which is where real money would go.
- Vendor-integrated free tiers mean less operational glue.

### Negative

- Slower discovery than the README envisions; the product is less "real-time".
- Meaningful engineering effort spent on checkpointing and budget accounting that
  a paid always-on worker would not need.
- Quota ceilings are hard walls, and hitting one degrades the product.
- Free tiers can change or disappear, and we do not control that.
- Some product ideas in the README (broad headless-browser scraping, per-job LLM
  analysis) are simply not reachable at zero cost.

### Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| A provider removes or reduces its free tier | Medium | Keep provider-specific code behind thin adapters; avoid deep coupling to proprietary APIs |
| Silent quota exhaustion stops discovery unnoticed | High | Track usage per quota in the database; surface it on the dashboard; alert before the ceiling |
| AI costs creep above zero | Medium | Hard budget counter checked before every call; cache by content hash; fail closed |
| 10 ms CPU limit breaks a parser as sources grow | Medium | Keep parsing per-invocation batches small; move CPU-heavy work to queue consumers with their own budget |
| Free-tier design ossifies into a scaling ceiling | Medium | Rules 1–2 keep the design paid-tier-compatible; scaling up should mean raising limits, not rewriting |

## Revisit if

- The owner decides a small monthly budget is acceptable, which would reopen
  hosting, database, and AI decisions together.
- The product gains enough users that free quotas are exhausted by real usage
  rather than by inefficiency.
- A dependency's free tier is withdrawn.
