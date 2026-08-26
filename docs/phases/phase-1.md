# Phase 1 — Onboard, Discover, Match, Apply

Phase 1 delivers one complete path and nothing else:

> A user onboards by uploading a résumé, the system fetches jobs, matches them
> against that profile, and applies to the good ones.

Everything here is bound by the [rulebooks](../rulebook/) and the
[ADRs](../adr/), particularly the [zero-cost
constraint](../adr/0002-free-tier-only-constraint.md).

## Scope

| # | Area | Included |
| --- | --- | --- |
| 1 | **Onboarding** | Résumé upload, parsing, profile review and edit, email/password login |
| 2 | **Job fetching** | Collectors, normalization, deduplication, job storage |
| 3 | **Job matching** | Deterministic scoring against the profile, ranked recommendations |
| 4 | **Auto apply** | Eligibility, form handling, answer suggestions, user approval, submission |

### Explicitly not in Phase 1

Cut so they are decisions rather than drift. Several appear in the README's
Phase 1; they are deferred anyway.

- Companies as a first-class feature — target companies, monitoring, hiring counts
- News, trends, mass-hiring detection
- Contacts, outreach, follow-ups
- Application tracking beyond what auto-apply itself records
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
CPU-bound and Workers has no headless browser.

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

# 4. Auto apply

The highest-risk area in the phase: it acts on a user's behalf, against third-party
systems, using their real identity. It is scoped accordingly.

### What is achievable, and what is not

Workers has **no headless browser**. Arbitrary "fill in any application form"
automation is not possible on this infrastructure, and pretending otherwise would
build something that fails on most sites. Phase 1 therefore covers:

| Mode | Phase 1 |
| --- | --- |
| **Assisted** — prepare everything, user submits on the source site | **Yes** |
| **Semi-automated** — submit via a documented ATS API, user approves each | **Yes, where the ATS allows it** |
| Fully automated, no approval | **No** |
| Arbitrary form-filling via a browser | **No** — not possible here |

Greenhouse and Lever were chosen in B3 partly for this: they have documented
application endpoints, so submission is an API call rather than browser
automation.

### D1 — Eligibility check

Before anything is prepared: score above threshold, profile confirmed, résumé
present, required fields answerable, not already applied. Fails closed.

**Done when:** ineligible jobs never reach the apply flow, with the reason
recorded.

### D2 — Application requirements

Derive what a given application needs — résumé, fields, and its custom questions —
from the ATS API.

**Done when:** requirements are known before the user is asked anything.

### D3 — Answer suggestions

Custom questions ("Why do you want to work here?", "Years with React?") answered
from the profile where deterministic, and via **Groq** where genuinely open-ended.

AI-ration priority 1 — user-triggered, low-volume, high-value. Profile data goes
to Groq only, never the Gemini fallback.

**Done when:** suggestions are drafted, clearly editable, and never submitted
unreviewed.

### D4 — Review and approval

**Every application is shown in full and approved by the user before submission.**
No silent sends in Phase 1. This is a deliberate product stance, not a technical
limitation: an application is sent under the user's name and can only be sent
once.

**Done when:** nothing is transmitted without an explicit approval recorded.

### D5 — Submission and audit trail

Submit via the ATS API; record request, response, timestamp, and outcome.
Idempotent on `(user_id, job_id)` — a retry must never double-apply.

**Done when:** an application is submitted at most once, and every attempt is
reconstructable from the audit trail.

### D6 — Assisted fallback

Where no API exists: prepare everything — tailored résumé, drafted answers — and
hand off to the source's application URL. The user finishes there.

**Done when:** a job with no API still gets full preparation and a clean handoff.

---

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
| Application review | `/jobs/:id/apply` |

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
