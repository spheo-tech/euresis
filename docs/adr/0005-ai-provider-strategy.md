# ADR-0005: AI provider strategy — Groq primary, Workers AI for embeddings

- **Status:** Accepted
- **Date:** 2026-08-26
- **Deciders:** Project owner
- **Supersedes:** none
- **Superseded by:** none

## Context

AI is the last undecided piece of the stack, and the hardest, because it is the
one component with no comfortable free tier. Everything else — compute, database,
queue, hosting — has a free plan that comfortably covers expected usage. Inference
is billed per token nearly everywhere.

[ADR-0002](0002-free-tier-only-constraint.md) rule 5 already states the principle:
**AI is rationed, not ambient.** This ADR decides who provides it and how the
ration is enforced.

The README implies AI on every discovered job — classification, skill extraction,
summarization, matching, news classification, trend detection, company analysis,
and outreach personalization. At any realistic discovery volume that is thousands
of LLM calls per day, which no free tier supports.

### What the free tiers actually give us

Investigated 2026-08-26:

| Provider | Free allowance | Trains on your data? |
| --- | --- | --- |
| **Groq** | 1,000 req/day, 30 RPM on Llama 3.3 70B; no credit card | **No** — account-wide, not split by tier |
| **Google Gemini** | 1,000–1,500 req/day on 2.5 Flash / Flash-Lite; 50 req/day on 2.5 Pro | **Yes on the free tier** (except EEA/UK/CH) |
| **Cloudflare Workers AI** | 10,000 Neurons/day, shared across all models | No |
| **Mistral La Plateforme** | Free developer tier, rate limited | Varies |

The Workers AI number needs translating, because "10,000 Neurons" sounds larger
than it is:

| Workload | Neuron cost | Requests within the daily free pool |
| --- | --- | --- |
| Llama 3.2 1B, ~100-token response | ~4,280 | **~38 per day** |
| `bge-m3` embeddings, ~500-token input | ~5.4 | **~1,850 per day** |

That asymmetry is the single most important fact in this decision. Workers AI is
**not viable for generation** at ~38 requests/day, but is genuinely useful for
**embeddings** at ~1,850/day.

## Decision

We will use a **two-provider split, chosen by workload**, with a hard budget
counter in front of both.

| Workload | Provider | Why |
| --- | --- | --- |
| Text generation and classification | **Groq** (Llama 3.3 70B) | 1,000 req/day free, fast, and contractually does not train on our data |
| Embeddings | **Cloudflare Workers AI** (`bge-m3`) | ~1,850/day within the free pool, and reached via a binding rather than an outbound call, so it spends no subrequest |
| Overflow / fallback | **Gemini 2.5 Flash-Lite** | Another ~1,000 req/day, used only for non-sensitive content |

### Who runs these models, and what they cost us in infrastructure

Stated explicitly because it is easy to assume otherwise later:

| Provider | Operated by | Model | Model weights |
| --- | --- | --- | --- |
| Groq | Groq Inc., on LPU inference hardware | Llama 3.3 70B | Meta, open weights |
| Cloudflare Workers AI | Cloudflare | `bge-m3` | BAAI, open weights |
| Gemini | Google | Gemini 2.5 Flash-Lite | Google, proprietary |

**No Anthropic or OpenAI model is used**, and none was a candidate: neither offers
a free API tier, so both are excluded by [ADR-0002](0002-free-tier-only-constraint.md)
before any question of quality arises.

**All three are provider-hosted, so none adds infrastructure of ours.** There is
no GPU to rent, no weights to store, and no inference server to operate — that is
precisely why self-hosted open weights was rejected below. In dollar terms the AI
layer is free and adds nothing to running cost.

It is not free of *budget*, though, and the distinction matters when writing a
collector:

- **Groq and Gemini are outbound HTTP calls** from the Worker, so each one spends
  one of the **50 subrequests per invocation** allowed by
  [ADR-0003](0003-backend-framework-hono-on-cloudflare-workers.md). An AI call
  inside a collector loop competes with that collector's source fetches for the
  same allowance.
- **Workers AI is not an outbound call.** It is reached through a runtime binding
  and costs no subrequest — but its Neurons are billed to the **same Cloudflare
  account** as our Workers, Queues, and KV, so it shares a quota pool with our
  compute rather than being independent of it.

So the AI layer spans three separate free quotas at zero dollars, one of which is
entangled with our own compute account. The budget counter tracks all three for
that reason.

### Groq is the default, and the reason is privacy, not just quota

Groq and Gemini offer comparable free volume. Groq wins because **Gemini's free
tier permits Google to train on submitted prompts and to have human reviewers
read them.** This platform processes user résumés, work histories, salary
expectations, and career goals. Sending that to a tier with those terms is not
acceptable, and the fact that it is free does not change that.

Groq's no-training posture is account-wide and applies to the free tier, which
makes it the only mainstream free option we can send profile data to.

Gemini therefore stays as an overflow path **only for content that is already
public** — job descriptions and news articles scraped from the open web — and
never for user profile data.

### AI is rationed by architecture, not by intention

Rule 5 of ADR-0002 becomes concrete here:

1. **Deterministic first.** Normalization, deduplication, and the bulk of scoring
   are ordinary code — string normalization, token overlap, and rules. No model
   call is involved in the common path.
2. **AI only past a pre-filter.** A job reaches an LLM only if cheap deterministic
   scoring already suggests it matters to a user. Most discovered jobs never do.
3. **Embeddings over generation.** Semantic dedup and news relevance are
   similarity problems, and an embedding is roughly a thousand times cheaper than
   a generation. Reach for a vector before reaching for a prompt.
4. **Cache by content hash.** Identical input never pays twice. A job description
   seen on three sources is embedded once.
5. **Batch aggressively.** One prompt classifying twenty jobs, not twenty prompts.
6. **Budget before spend.** Every call passes a counter that knows the day's
   remaining allowance. At the ceiling the system degrades — it queues the work for
   tomorrow — rather than failing or silently skipping.

### Where the ration is spent

In priority order, when the budget is scarce:

| Priority | Use | Rationale |
| --- | --- | --- |
| 1 | Outreach personalization | User-visible, user-triggered, low volume, high value |
| 2 | Résumé / profile skill extraction | Once per user per update; quality compounds everywhere |
| 3 | High-scoring job analysis | Only jobs that passed the deterministic pre-filter |
| 4 | News classification | Batched, and embeddings do most of the work |
| 5 | Company / trend analysis | Scheduled, batched, tolerant of delay |

Anything not on this list does not get a model call.

## Alternatives considered

### Gemini as primary

More generous on paper, and Flash-Lite is fast and capable. Rejected as primary
on the training terms described above. The privacy cost is not worth the marginal
quota, particularly for résumé data.

### Cloudflare Workers AI as primary

The tidiest architecturally — one vendor, in-process, no external subrequest,
and it satisfies ADR-0002 rule 7. Rejected for generation on arithmetic: **~38
requests per day** is not a product. It is retained for embeddings, where the same
free pool yields ~1,850 requests/day.

### Bring-your-own-key

Let each user supply their own API key, moving cost to them. Genuinely viable, and
worth revisiting, but rejected for now because it puts a signup wall in front of a
core feature and makes the product's quality depend on what the user configured.
Reasonable as a later escape hatch for power users who want more throughput.

### Self-hosted open weights

Free of per-token cost, but requires a GPU, and no free tier provides one.
Directly contradicts ADR-0002.

### No AI at all

Worth stating, because it is closer to viable than it sounds. Deterministic
matching, TF-IDF similarity, and rule-based classification would deliver a large
share of the product's value. Rejected because outreach personalization and
résumé understanding genuinely need a model — but the ration above is designed so
that the platform still works, degraded, when the AI budget is exhausted.

## Consequences

### Positive

- **Zero cost**, holding the ADR-0002 line.
- **User profile data never reaches a provider that trains on it.**
- **Embeddings are effectively free** at our volume, and they cover semantic dedup
  and news relevance — the two highest-volume AI-shaped problems.
- **Provider diversity** means one provider's outage or policy change degrades the
  system rather than stopping it.
- **The rationing discipline is good engineering regardless of cost.** Deterministic
  code is faster, more debuggable, and more testable than a model call.

### Negative

- **Two providers, two SDKs, two sets of limits** to track — a direct violation of
  ADR-0002 rule 7, accepted here because the arithmetic leaves no single-vendor
  option.
- **1,000 generations/day is a hard ceiling.** With more than a handful of active
  users, AI features become a queue rather than an interaction.
- **Quality below frontier models.** Llama 3.3 70B is capable but is not Claude or
  GPT-class, and outreach copy will show it.
- **Meaningful engineering spent on budget accounting, caching, and batching** that
  a funded project would simply not need.
- **Free tiers are unilateral.** Groq's limits or terms can change without notice,
  and Gemini already cut free quotas in late 2025.
- **Gemini's fallback is restricted to public content**, which makes it less useful
  than its quota suggests.

### Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Daily generation budget exhausted by normal use | High | Priority ordering above; queue overflow to the next day; never fail a user action silently |
| A provider changes free terms or removes the tier | Medium | All calls go through one `lib/ai` adapter with a provider-agnostic interface; swapping is a config change |
| Profile data leaks to a training-enabled tier via the fallback | Low, severe | Sensitivity is a required argument at the call site, not a convention; the adapter refuses to route sensitive payloads to Gemini |
| Embedding pool exhausted by a large backfill | Medium | Backfills run locally against the same database (ADR-0002), not through the free pool |
| Cache grows unbounded | Medium | Content-hash cache with TTL and a size ceiling |
| Batching degrades output quality | Medium | Cap batch size; keep a per-item schema so one bad item cannot corrupt the batch |

## Revisit if

- A budget appears. Even $5–20/month changes this decision entirely, and would
  make a single frontier provider both simpler and better.
- Groq's free tier is withdrawn or materially reduced.
- Real usage shows the deterministic path handles more than expected, in which
  case the AI surface could shrink further rather than grow.
- Bring-your-own-key becomes worth offering to power users.
- Turso's native vector support proves inadequate for embedding storage, which
  would reopen [ADR-0001](0001-use-turso-as-primary-database.md)'s vector question
  alongside this one.
