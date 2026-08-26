# Phase 1 — Onboard, Discover, Match, Apply

Phase 1 delivers one complete path and nothing else:

> A user onboards by uploading a résumé, the system fetches jobs, matches them
> against that profile, prepares an application for every good one, and the user
> sends it with a single tap.

Everything up to the send is unattended. The tap exists because submission APIs
require the **employer's** credentials, which no candidate-side product can
obtain — see [§4](#4-one-click-apply) for the evidence and what would change it.

Everything here is bound by the [rulebooks](../rulebook/) and the
[ADRs](../adr/), particularly the [zero-cost
constraint](../adr/0002-free-tier-only-constraint.md).

## Scope

| # | Area | Included |
| --- | --- | --- |
| 1 | **Onboarding** | Résumé upload, parsing, profile review and edit, email/password login |
| 2 | **Job fetching** | Collectors, normalization, deduplication, job storage |
| 3 | **Job matching** | Deterministic scoring against the profile, ranked recommendations |
| 4 | **One-click apply** | Eligibility, requirements, prepared answers, one-tap send, audit trail |

### Explicitly not in Phase 1

Cut so they are decisions rather than drift. Several appear in the README's
Phase 1; they are deferred anyway.

- Companies as a first-class feature — target companies, monitoring, hiring counts
- News, trends, mass-hiring detection
- Contacts, outreach, follow-ups
- Application tracking beyond what the apply flow itself records
- Notifications beyond what the apply flow needs
- Dashboard analytics and weekly reports

A `Company` row still exists as a job's employer, because a job needs one. It has
no monitoring, no metrics, and no campaign behaviour in this phase.

---

# 1. Onboarding

## The product decision

Registration is **résumé-first**. The user uploads a résumé and sets an email and
password; everything else — name, contact details, skills, experience, roles,
education, locations — is parsed from that résumé and presented for review. They
correct what the parser got wrong and confirm.

This is the moment the platform earns trust. A job seeker has already written
their professional history down once, and asking them to retype it into a
twenty-field form is the likeliest abandonment point in the product.

Login is deliberately ordinary: email and password.

## The constraint that shapes it

**Résumé parsing cannot happen during the registration request.** PDF extraction
is CPU-bound against a
[10 ms CPU limit](../adr/0003-backend-framework-hono-on-cloudflare-workers.md),
and structuring needs a [rationed LLM call](../adr/0005-ai-provider-strategy.md).

So registration is asynchronous, and the interface is built around that rather
than hiding it:

```
Upload résumé + email + password
        ↓
Account created, user logged in        ← fast, synchronous
        ↓
Résumé stored, parse job queued
        ↓
"Reading your résumé", live progress   ← polled
        ↓
Parsed profile presented for review
        ↓
User confirms → profile is live
```

The user is never blocked on the parse. A parse failure never fails registration.

## 1.1 Data model

One `User` row holds the account **and** the profile. There is no separate
profile table — same lifecycle, same owner, one row.

```
User
├── id
├── email (unique), password_hash
├── full_name, headline, phone, location
├── total_experience_months
├── links                    json, CHECK(json_valid)
├── preferred_roles          json
├── preferred_locations      json
├── minimum_salary
├── profile_status           'pending'|'parsing'|'ready'|'confirmed'|'failed'
├── profile_confirmed_at
└── created_at
```

The one-to-many parts stay separate, because a user has many of each — this is
normalization, not a second user model:

```
UserSkill            UserExperience          UserEducation
├── user_id          ├── user_id             ├── user_id
├── skill_id         ├── organisation        ├── institution
├── source           ├── title               ├── qualification
└── confidence       ├── started, ended      ├── started, ended
                     ├── summary             └── source
                     └── source

Resume                          Session
├── id, user_id                 ├── id, user_id
├── r2_key, filename            ├── expires_at
├── mime_type, size_bytes       └── created_at
├── extracted_text
├── parse_status, parse_error
├── attempts
└── uploaded_at
```

Per [ADR-0001](../adr/0001-use-turso-as-primary-database.md): status columns are
`TEXT` with `CHECK` constraints, not enums; JSON columns are `TEXT` with
`CHECK (json_valid(...))` and parsed through Zod on read.

Every parsed row records `source` (`parsed` or `user`), so re-parsing never
overwrites a correction the user made.

## 1.2 Work items

### A1 — Résumé upload and storage

PDF or DOCX, max 5 MB, stored in R2. Creates the `Resume` row with
`parse_status = 'pending'` and enqueues the parse. Validates **by magic bytes,
not file extension**. No parsing in this endpoint.

**Done when:** the file is in R2, the row exists, the queue message is emitted,
and bad input is rejected with a useful error.

### A2 — Registration and session

`POST /auth/register` — email, password, and résumé in one multipart request.
Creates the user, hashes the password, opens a session, returns immediately.

Hashing uses **Argon2id or scrypt via WebCrypto**; bcrypt's native bindings do
not run on Workers. Sessions are opaque database tokens — never a JWT carrying
profile data — in `HttpOnly` + `Secure` + `SameSite=Lax` cookies.

**Done when:** registration returns a session in one round trip, duplicate email
gives a clean error, and the résumé is queued.

### A3 — Text extraction worker

Queue consumer. Pulls from R2, extracts text with **`unpdf`** (serverless PDF.js
build, no canvas dependency, tested against Workers).

The CPU-risky step. Extract **page by page with a checkpoint after each**, so a
long résumé spans invocations. Most are one or two pages and finish in one pass;
the checkpointing exists for the ones that do not.

**Done when:** a two-page PDF yields sensible text, a ten-page one completes
across invocations, and an image-only PDF fails with an actionable `parse_error`.

### A4 — Profile structuring

`extracted_text` → structured profile. One **Groq** call against a Zod schema
([ADR-0005](../adr/0005-ai-provider-strategy.md)); malformed output is rejected,
not written optimistically. Skills are matched against the existing `Skill` table
so "React.js" and "React" do not become two rows.

AI-ration priority 2: once per user, and its quality compounds through every
match the user ever sees. If the budget is exhausted the job defers rather than
fails — the user sees "still working", per ADR-0002 rule 6.

**Done when:** a real résumé produces a profile a person recognises as correct,
malformed output is rejected cleanly, and budget exhaustion defers.

### A5 — Parse status endpoint

`GET /profile/parse-status` returns stage and message for the frontend to poll:
`pending → extracting → structuring → ready → confirmed`, plus `failed` with a
reason.

**Done when:** each stage is observable and failure is distinguishable from
slowness.

### A6 — Profile review and edit

Every parsed field editable; low-confidence fields marked so attention goes where
it is needed. Confirming sets `profile_confirmed_at` and marks edited fields
`source = 'user'`.

This screen also captures what the résumé cannot give us and matching needs:
**preferred roles, preferred locations, and minimum salary.**

**Done when:** a user can correct any field, add preferences, confirm, and see it
persist with sources attributed correctly.

### A7 — Manual fallback

If parsing fails — image-only PDF, corrupt file, unusual layout — the user enters
the profile manually and can re-upload.

Not an edge case to defer: it is the only path for every résumé the parser cannot
read.

**Done when:** a user whose résumé fails can still complete a profile.

### A8 — Login and logout

`POST /auth/login`, `POST /auth/logout`. Failures must not reveal whether an
email exists — same message, and the hash is verified even for unknown emails so
timing does not leak either. Rate limited by IP and by email.

**Done when:** valid credentials open a session, invalid ones are
indistinguishable from unknown accounts, and repeated attempts are throttled.

---

# 2. Job fetching

Collectors run under the [single cron dispatcher](../adr/0002-free-tier-only-constraint.md),
one source per invocation, one page per invocation
([50-subrequest cap](../adr/0003-backend-framework-hono-on-cloudflare-workers.md)).

### B1 — Collector interface and runner

The shared runner owns pagination, retry, backoff, checkpointing, and quota
accounting. A collector supplies only what is source-specific: how to build the
request, and how to map a response to a normalized job.

Per the [server rulebook](../rulebook/backend.md), adding a source means
implementing the interface — never copying an existing collector.

**Done when:** a collector can be added in one file with no changes to the runner.

### B2 — Cron dispatcher

One trigger. Reads a `source_schedule` table, picks what is due, enqueues it.
Adding a source is a row, never a new cron trigger.

**Done when:** sources are polled in rotation and a new source needs no
infrastructure change.

### B3 — First collectors: Greenhouse and Lever

Structured JSON ATS APIs, chosen over HTML scraping because parsing HTML is
CPU-bound and Workers has no headless browser. Their **read** endpoints are
public and need no credentials, which is what makes them viable here; their
write endpoints are not usable by us, for the reasons in [§4](#4-one-click-apply).

**Done when:** both return normalized jobs, paginate across invocations, and
resume from a checkpoint.

### B4 — Normalization

Title, company, location, remote status, employment type, salary, skills,
description, experience, source, application URL, dates — into the canonical
shape.

**Done when:** the same job from two sources produces the same normalized fields.

### B5 — Deduplication

Deterministic key first: `company_id + normalized_title + normalized_location +
source + external_job_id`. Near-duplicates that survive it are caught with
`bge-m3` embeddings on Workers AI — cheap, and free of subrequest cost since it
is a binding, not a fetch.

One canonical `Job` with many `JobSource` rows; source information is preserved,
never discarded.

**Done when:** the same role from Greenhouse and a career page becomes one job
with two sources.

---

# 3. Job matching

**Deterministic, not AI.** This is the highest-volume operation in the system —
every job against every user — and [ADR-0005](../adr/0005-ai-provider-strategy.md)
rations LLM calls to roughly a thousand a day. Matching by prompt is arithmetically
impossible, and it does not need one: the inputs are structured on both sides.

### C1 — Scoring engine

```
Score = Skill Match + Experience Match + Location Match
      + Salary Match + Role Match + Seniority Match
```

Skill matching uses the shared `Skill` table so both sides speak the same
vocabulary, with embedding similarity for skills that are not exact matches.
Pure functions in `domain/`, no framework or platform imports, unit-tested
without a Worker.

**Done when:** a known profile and job produce a stable, explainable score.

### C2 — Match explanations

The score is shown with its reasons — "✓ React ✓ 2+ years ✓ Hyderabad" — derived
from the same computation, not generated afterwards. No LLM involved.

**Done when:** every displayed score can state why it is what it is.

### C3 — Scoring worker and recommendation feed

Scores on job discovery and on profile change, written to `JobScore`. The feed
reads precomputed scores rather than scoring at request time.

**Done when:** the feed is a ranked read, and a profile edit triggers a rescore.

---

# 4. One-click apply

## What is automated, and what is not

Everything up to the send is automated: discovery, deduplication, matching,
eligibility, résumé selection, and drafted answers to the application's questions.
The user's only action is a single tap to approve.

This is not a manual step dressed up. The work is done before the user opens the
app; what they supply is a **decision**, not labour. The realistic loop is that a
user opens the app to eight already-prepared applications and taps through them in
about two minutes — which is the [README](../../README.md)'s stated end goal.

```
Discovery → Dedup → Match → Eligibility → Prepare → [ user taps ] → Submitted
└───────────────── automated, unattended ──────────┘              └─ recorded ─┘
```

## Why the tap exists

Two reasons, and the first is not negotiable by engineering.

**1. Submission APIs need the employer's credentials.** Verified 2026-08-26
across all three target ATSs:

| ATS | Read jobs | Submit application |
| --- | --- | --- |
| Greenhouse | Public, no auth | Basic Auth with **the employer's** Job Board API key |
| Ashby | Public, no auth | BasicAuth, `candidatesWrite` on **the employer's** instance |
| SmartRecruiters | Public | Application API, for the employer's **own** career site |

These endpoints exist so an employer can build a custom careers page against
their own ATS. The key is issued inside a hiring company's account by their
admin; it is not purchasable, licensable, or otherwise obtainable by a third
party, and it grants write access to that company's candidate pipeline rather
than anything scoped to one applicant. There is therefore no lawful automated
submission path for a candidate-side product without a per-employer agreement.

**2. An application is irreversible and carries the user's name.** It is sent
once, under their real identity, to an employer they may care about. A wrong
automated application cannot be recalled. Keeping a person on that specific step
is defensible design independent of the credentials problem.

## The submitter is pluggable

The user-facing flow is identical regardless of how a job is ultimately sent. Only
the final step varies, behind one interface:

| Submitter | How it sends | Phase 1 |
| --- | --- | --- |
| `handoff` | Opens the ATS application page with the prepared answers for the user to confirm | **Yes** — works for every source |
| `api` | POSTs directly to the ATS, for employers who have supplied a key | Interface only; **no employers at launch** |

`api` exists as a seam, not a feature. If the product later pursues employer
partnerships, a company's key lands in an admin-managed table and their jobs
become genuinely one-tap — with no change to the flow the user already knows.
Building the seam now costs almost nothing; retrofitting it later would mean
reworking the apply path.

**Never** attempt submission with credentials the platform was not issued for
that employer.

## Work items

### D1 — Eligibility check

Runs before anything is prepared: score above the user's threshold, profile
confirmed, résumé present, required questions answerable, not already applied,
posting still open. Fails closed, and records why.

**Done when:** ineligible jobs never enter preparation, each with a recorded
reason.

### D2 — Application requirements

Read what the posting needs — fields, résumé format, and its custom questions —
from the ATS job endpoint, which is public.

**Done when:** requirements are known before the user is asked anything.

### D3 — Answer preparation

Deterministic answers come from the profile (years of experience, location, work
authorisation, notice period). Genuinely open-ended questions ("Why this
company?") go to **Groq**, AI-ration priority 1 — user-scoped, low-volume,
high-value ([ADR-0005](../adr/0005-ai-provider-strategy.md)).

Profile text goes to Groq only, never the Gemini fallback.

Answers are prepared **ahead of the user opening the app**, so the application is
already waiting rather than being generated while they watch.

**Done when:** a prepared application has every question answered and every answer
editable.

### D4 — Review and one-click send

One screen: the job, the match reasons, the résumé being sent, every answer, all
editable. One primary action.

Mobile first — this is the screen users will spend the most time in, and most of
them on a phone.

**Done when:** a user can review and send in a single tap, or edit any answer
first.

### D5 — Submission and audit trail

Dispatches through the configured submitter. Records request, response,
timestamp, outcome, and the exact answers sent. Idempotent on
`(user_id, job_id)` — a retry must never double-apply.

**Done when:** an application is sent at most once and every attempt is
reconstructable.

### D6 — Applied state

Track what was applied to, so it is excluded from future matching and the user
can see their history. This is the minimum needed to keep the loop honest, not
the full Phase 4 tracker.

**Done when:** applied jobs never resurface as recommendations.

## Preparation preference

The profile carries an `auto_prepare_enabled` flag and a score threshold. It is
named for what it does — nothing in Phase 1 applies without a tap, and a setting
called `auto_apply` would promise otherwise. It controls **how aggressively
applications are prepared**:

- Off — prepare only when the user opens a job
- On — prepare every eligible job above the threshold in advance, so the queue is
  waiting

The flag is where genuine automation would attach if the `api` submitter ever has
employers behind it. Its meaning would then widen for those jobs only, and the
setting must say plainly which jobs it applies to.

# Cross-cutting

## Frontend

Conventions are the [web rulebook](../rulebook/frontend.md). Specific to Phase 1:

**Mobile first** — every screen designed at 320–430 px, then widened. The résumé
upload must work from a phone's file picker, and the parse-waiting state must
survive a screen lock and return.

**Theme** — dark black background, green primary, gray secondary, declared once
in `app.css` under `@theme` and used only through named roles:

| Token | Role |
| --- | --- |
| `bg-background` | Near-black page background |
| `text-primary` / `bg-primary` | Green — headings, accents, links, buttons |
| `text-secondary` | Gray — body copy and supporting text |

Green reads as *success* by default, so semantic feedback states need their own
distinct tokens or a confirmation becomes indistinguishable from ordinary UI.
Settle this when the tokens are defined.

| Screen | Route |
| --- | --- |
| Register | `/register` |
| Parsing | `/register/parsing` |
| Profile review | `/register/review` |
| Manual entry | `/register/manual` |
| Login | `/login` |
| Job feed | `/jobs` |
| Job detail and apply | `/jobs/:id` |
| Prepared application review and send | `/jobs/:id/apply` |

## Security

- Argon2id or scrypt via WebCrypto. Never bcrypt on Workers.
- Opaque database sessions; `HttpOnly` + `Secure` + `SameSite=Lax`.
- Résumés private in R2, reachable only by short-lived signed URLs scoped to the
  owner.
- **Résumé and profile text goes to Groq only, never Gemini** — Gemini's free
  tier trains on submitted prompts ([ADR-0005](../adr/0005-ai-provider-strategy.md)).
  The AI adapter enforces this by requiring sensitivity at the call site.
- Rate limit registration, login, and apply.
- Account deletion removes the R2 object and extracted text, not just rows.

## Deferred

- Email verification and password reset — both need an email provider, not yet chosen
- OAuth / social login
- Multiple résumés per user; Phase 1 stores one, replaceable
- Résumé re-parsing without losing user edits
- Per-application résumé tailoring

---

# Implementation status

Phase 1 is implemented. `web/` is the React Router v8 application, `server/` the
Hono Worker.

| Area | Items | State |
| --- | --- | --- |
| Onboarding | A1–A8 | Done |
| Job fetching | B1–B5 | Done |
| Job matching | C1–C3 | Done |
| One-click apply | D1–D6 | Done |

Verified: 38 domain tests pass, both projects typecheck, the Worker bundles with
all bindings, the web app builds, and the schema applies to a real libSQL
database with its constraints enforced.

## Deviations from the plan

Recorded because the plan named specifics that turned out to be wrong.

**Password hashing is PBKDF2-SHA256, not Argon2id.** Workers' WebCrypto has no
native Argon2, and a WASM implementation would spend the 10 ms CPU budget on
every login. PBKDF2 at 210,000 iterations is the strongest primitive available
in-runtime. Hashes are stored with an algorithm prefix so this can be migrated
without invalidating accounts.

**Skill weight in scoring is 50 of 100, not the even spread first written.** A
job matching one skill in four still scored 72 because the other five components
carried it. The test that caught this is kept.

**Requirements (D2) are a fixed base set, not read per posting.** Greenhouse and
Lever expose custom application questions only through their authenticated
endpoints — the same credentials wall as submission. The prepared application
covers the fields every posting asks for; per-posting questions arrive with the
`api` submitter, if it ever has employers behind it.

**Vitest runs as two projects.** The Workers pool opens a remote proxy session
for the AI binding and so demands a Cloudflare API token, which would make the
default test command unrunnable without credentials. Domain logic is pure and
runs under plain node; the Workers-runtime suite has its own config.

## Before this runs against real infrastructure

Provisioning, not code:

1. Create the Turso database and set `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`.
2. Create the R2 bucket `euresis-resumes`.
3. Create the queues `euresis-tasks` and `euresis-tasks-dlq`.
4. Set `GROQ_API_KEY` as a Wrangler secret.
5. Run `npm run migrate` in `server/`.
6. Seed job sources via `POST /sources` with a Greenhouse or Lever board token.
