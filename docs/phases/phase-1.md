# Phase 1 — Core Intelligence Loop

The first version focuses on the loop that makes the product work at all: a user
exists, the system understands their profile, jobs are discovered and scored
against it, and automation runs in the background.

Everything here is bound by the [rulebooks](../rulebook/) and the
[ADRs](../adr/), particularly the [zero-cost
constraint](../adr/0002-free-tier-only-constraint.md).

## Scope

| Area | Included |
| --- | --- |
| **Account** | Registration by résumé upload, résumé parsing, profile review and edit, email/password login |
| Jobs | Collectors, normalization, deduplication, job storage, search, scoring, recommendations |
| Companies | Company records, target companies, monitoring, hiring counts |
| Automation | Cron dispatcher, queue workers, scheduled collectors, notifications |

**Current priority: the Account area.** It is specified in full below; the
remaining areas get the same treatment as they are started.

---

# 1. Accounts and Profiles

## The product decision

Registration is **résumé-first**. The user uploads a résumé and sets an email and
password; everything else about them — name, contact details, skills, experience,
roles, education, locations — is parsed out of that résumé and presented to them
for review. They correct what the parser got wrong and confirm.

This matters because it is the moment the platform earns trust. A job seeker has
already written their entire professional history down once. Asking them to
retype it into a twenty-field form is the most likely point of abandonment in the
product, and the parsed-profile screen is the first proof that the system
understands them.

Login is deliberately ordinary: email and password.

## The constraint that shapes the design

**Résumé parsing cannot happen during the registration request.**

PDF text extraction is CPU-bound, and Workers allows
[10 ms of CPU per invocation](../adr/0003-backend-framework-hono-on-cloudflare-workers.md).
Structuring the extracted text into a profile additionally requires an LLM call,
which is [rationed](../adr/0005-ai-provider-strategy.md) and slow.

So registration is **asynchronous**, and the interface is built around that fact
rather than hiding it:

```
Upload résumé + email + password
        ↓
Account created immediately, user is logged in     ← fast, synchronous
        ↓
Résumé stored, parse job queued
        ↓
User sees "reading your résumé" with live progress ← polled
        ↓
Parsed profile presented for review and correction
        ↓
User confirms → profile is live
```

The user is never blocked on the parse. They have an account and a session from
the first moment; the profile fills itself in behind them.

---

## 1.1 Data model

```
User                          UserProfile
├── id                        ├── user_id
├── email (unique)            ├── full_name, headline, phone, location
├── password_hash             ├── total_experience_months
├── created_at                ├── links (json)
└── email_verified_at         ├── source: 'parsed' | 'edited'
                              └── confirmed_at
Resume                        
├── id, user_id               ProfileSkill
├── r2_key, filename          ├── profile_id, skill_id
├── mime_type, size_bytes     ├── source: 'parsed' | 'user'
├── extracted_text            └── confidence
├── parse_status              
├── parse_error               ProfileExperience / ProfileEducation
├── attempts                  ├── profile_id
└── uploaded_at               ├── organisation, title, dates, summary
                              └── source
Session
├── id, user_id, expires_at
└── created_at
```

Notes that follow from [ADR-0001](../adr/0001-use-turso-as-primary-database.md):

- `parse_status` is `TEXT` with a `CHECK` constraint, not an enum.
- `links` is `TEXT` with `CHECK (json_valid(links))`, parsed through Zod on read.
- Every parsed field records its `source`, so the UI can show what was inferred
  versus what the user typed, and so re-parsing never overwrites a user's edit.

## 1.2 Work items

### A1 — Résumé upload and storage

Accept a PDF or DOCX up to 5 MB, store it in R2, create the `Resume` row with
`parse_status = 'pending'`, and enqueue the parse job.

Validate the file **by content, not by extension** — check magic bytes. Reject
anything else with a clear message. The upload endpoint itself does no parsing.

**Done when:** a file lands in R2, a row exists, a queue message is emitted, and
an oversized or wrong-typed file is rejected with a useful error.

### A2 — Registration and session

`POST /auth/register` takes email, password, and the résumé upload, in one
multipart request. Creates the user, hashes the password, opens a session, and
returns immediately without waiting for the parse.

Password hashing uses **Argon2id or scrypt via WebCrypto** — bcrypt's native
bindings do not run on Workers. Sessions are opaque tokens in the database
(never a JWT with profile data in it), set as `HttpOnly`, `Secure`, `SameSite=Lax`
cookies.

Failure of the parse must never fail registration. The account exists regardless.

**Done when:** registration returns a session in one round trip, a duplicate email
gives a clean error, and the résumé is queued.

### A3 — Text extraction worker

Queue consumer. Pulls the file from R2 and extracts text with **`unpdf`**, which
ships a serverless build of PDF.js with no canvas dependency and is tested against
Workers.

This is the CPU-risky step. Extract **page by page**, checkpointing after each,
so a long résumé spans invocations rather than exceeding the CPU limit. Most
résumés are one or two pages and will finish in one pass; the checkpointing is
for the ones that do not.

Write `extracted_text`, set status to `extracted`, enqueue structuring.

**Done when:** a two-page PDF yields sensible text, a ten-page one completes
across invocations, and an image-only PDF fails with `parse_error` set to
something a human can act on.

### A4 — Profile structuring

Takes `extracted_text` and produces a structured profile: name, contact, links,
skills, experience entries, education, total experience.

One **Groq** call with a Zod-validated JSON schema
([ADR-0005](../adr/0005-ai-provider-strategy.md)). This is priority 2 in the AI
ration — it happens once per user per résumé, and its quality compounds through
every recommendation the user ever sees, so it is worth the spend.

The model output is parsed through Zod and rejected if malformed rather than
written optimistically. Skills are matched against the existing `Skill` table
before new rows are created, so "React.js" and "React" do not become two skills.

If the AI budget is exhausted, the job is queued for retry rather than failed —
the user sees "still working" rather than an error, per ADR-0002 rule 6.

**Done when:** a real résumé produces a profile a person would recognise as
correct, malformed model output is rejected cleanly, and budget exhaustion
defers rather than fails.

### A5 — Parse status endpoint

`GET /profile/parse-status` returns the current stage and a friendly message. The
frontend polls this while the user waits.

Stages: `pending` → `extracting` → `structuring` → `ready` → `confirmed`, plus
`failed` with a reason.

**Done when:** each stage is observable and a failure is distinguishable from
slowness.

### A6 — Profile review and edit

The screen the user lands on when parsing finishes. Every parsed field is
editable. Fields the parser was unsure about are marked, so attention goes where
it is needed rather than to everything equally.

Confirming sets `confirmed_at` and marks edited fields `source = 'user'`.

**Done when:** a user can correct any field, confirm, and see the profile persist
with edits attributed correctly.

### A7 — Manual fallback

If parsing fails — an image-only PDF, a corrupt file, an unusual layout — the user
is not stuck. They can enter the profile manually, and re-upload a different file.

This is not an edge case to defer. It is the path for every résumé the parser
cannot read, and without it those users cannot use the product at all.

**Done when:** a user whose résumé fails to parse can still complete a profile and
reach the dashboard.

### A8 — Login and logout

`POST /auth/login` with email and password; `POST /auth/logout` invalidates the
session.

Failures must not reveal whether an email exists — same message, and the password
hash is verified even for unknown emails so response timing does not leak either.
Rate limit by IP and by email.

**Done when:** valid credentials open a session, invalid ones are indistinguishable
from unknown accounts, and repeated attempts are throttled.

---

## 1.3 Frontend

Conventions are the [web rulebook](../rulebook/frontend.md); this section covers
only what is specific to these screens.

### Mobile first, and what that means here

Every screen is built at **320–430 px first** and then widened. Not "it does not
break on mobile" — designed for a phone, then given room on a desktop.

Concretely:

- Base Tailwind classes are the mobile layout. `sm:` and `md:` add desktop.
- Single column by default; multi-column only above `md`.
- Tap targets at least 44 px.
- The résumé upload must accept a file from a phone's file picker and camera
  roll, since a large share of users will register on a phone.
- Inputs use correct `type` and `inputmode` so mobile keyboards are right —
  `type="email"` for email, and never a bare text input for a numeric field.
- The waiting state must survive a screen lock and return; do not rely on an
  uninterrupted foreground session.

### Theme

Dark background, **green** primary, gray secondary. Declared once in `app.css`
under `@theme`, and used only through the named roles — never a raw hex or an
ad-hoc `text-gray-*` in a component:

| Token | Role |
| --- | --- |
| `bg-background` | Near-black page background |
| `text-primary` / `bg-primary` | Green — headings, accents, links, buttons, active states |
| `text-secondary` | Gray — body copy and supporting text |

Green carries an implicit meaning that gold did not: it reads as *success*. Since
this product also needs success and error states, the palette needs a distinct
positive-feedback color that is not the brand green, or confirmation states will
be indistinguishable from ordinary UI. Decide this when the tokens are defined.

### Screens

| Screen | Route | Notes |
| --- | --- | --- |
| Register | `/register` | Upload, email, password, in one form |
| Parsing | `/register/parsing` | Live progress; survives reload and screen lock |
| Profile review | `/register/review` | The trust moment — parsed fields, marked confidence, all editable |
| Manual entry | `/register/manual` | Fallback when parsing fails |
| Login | `/login` | Email and password |

Every API call goes through `createQuery` / `createMutation`
([web rulebook](../rulebook/frontend.md)); the parse-status poll is a `createQuery`
with a refetch interval, stopping when terminal.

The 150-line file cap applies, so the review screen will be several components —
one per profile section — not one long form.

---

## 1.4 Security

- Passwords hashed with Argon2id or scrypt via WebCrypto. Never bcrypt on Workers.
- Sessions are opaque database tokens, `HttpOnly` + `Secure` + `SameSite=Lax`.
- Résumés are private in R2, reachable only through signed, short-lived URLs
  scoped to the owning user. A résumé is among the most sensitive documents a
  person will upload here.
- Résumé text goes to **Groq only**, never to the Gemini fallback
  ([ADR-0005](../adr/0005-ai-provider-strategy.md) — Gemini's free tier trains on
  submitted prompts). The AI adapter enforces this by requiring sensitivity at
  the call site.
- Rate limit registration and login.
- Deleting an account deletes the R2 object and the extracted text, not just the
  database rows.

## 1.5 Deliberately deferred

Named so they are decisions rather than oversights:

- Email verification — the account works unverified in Phase 1.
- Password reset — needs an email provider, which is not yet chosen.
- OAuth / social login.
- Multiple résumés per user; Phase 1 stores one, replaceable.
- Résumé re-parsing on re-upload without losing user edits.
