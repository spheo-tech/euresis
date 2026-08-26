# 🚀 Job Intelligence & Automation Platform

> An AI-powered job-search intelligence and automation platform that continuously
> discovers, analyzes, scores, tracks, and acts on job opportunities based on a
> user's profile, skills, preferences, target companies, and career goals.

---

## 📌 Overview

This platform automates the majority of the modern job-search process.

Instead of requiring users to manually search job boards, check career pages, find
newly posted jobs, identify companies that are mass hiring, read hiring news,
compare jobs with their profile, find recruiters, write outreach messages, track
applications, remember follow-ups, and monitor target companies — the system
performs these tasks continuously in the background.

### Core principle

Approximately **90% of the platform's operations run as automated background jobs.**

The user interacts with the system mainly to:

1. Create and update their professional profile
2. Define job preferences
3. Select target companies
4. Review recommended opportunities
5. Approve important actions
6. Track their job-search progress

### Documentation

| Document | Contents |
| --- | --- |
| [docs/techstack.md](docs/techstack.md) | The chosen stack, and what was rejected |
| [docs/adr/](docs/adr/) | Architecture decision records — what we chose and why |
| [docs/rulebook/](docs/rulebook/) | Binding code conventions (frontend, backend, git) |
| [docs/phases/](docs/phases/) | Implementation plans, one per delivery phase |

---

## 🎯 Product goals

The platform should:

- Find relevant jobs automatically, and reduce duplicates
- Understand the user's professional profile
- Personalize job recommendations and score opportunities
- Detect companies that are actively hiring, and detect mass-hiring signals
- Personalize hiring news and trends
- Monitor target companies
- Identify relevant people for networking, and generate personalized outreach
- Track applications and manage follow-ups
- Notify users about high-value opportunities
- Automate repetitive job-search tasks

---

## 🧠 High-level architecture

```
                     ┌─────────────────────┐
                     │       USER          │
                     │                     │
                     │ Profile             │
                     │ Skills              │
                     │ Preferences         │
                     │ Target Companies    │
                     └──────────┬──────────┘
                                │
                                ▼
                     ┌─────────────────────┐
                     │      PWA / WEB      │
                     │                     │
                     │ Dashboard           │
                     │ Jobs                │
                     │ Companies           │
                     │ News & Trends       │
                     │ Applications        │
                     │ Outreach            │
                     └──────────┬──────────┘
                                │
                                ▼
                     ┌─────────────────────┐
                     │      API LAYER      │
                     │                     │
                     │ Authentication      │
                     │ Profile             │
                     │ Jobs                │
                     │ Companies           │
                     │ Applications        │
                     │ Campaigns           │
                     └──────────┬──────────┘
                                │
                                ▼
             ┌────────────────────────────────────┐
             │        AUTOMATION ENGINE           │
             │                                    │
             │ Scheduled Jobs                     │
             │ Queue Workers                      │
             │ AI Analysis                        │
             │ Scoring                            │
             │ Deduplication                      │
             │ Notifications                      │
             └────────────────┬───────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         ▼                    ▼                    ▼
  ┌─────────────┐      ┌──────────────┐     ┌─────────────┐
  │ Job Sources │      │ News Sources │     │ Company     │
  │             │      │              │     │ Sources     │
  │ ATS         │      │ News         │     │ Career Pages│
  │ Career Pages│      │ Blogs        │     │ Hiring Data │
  │ APIs        │      │ RSS          │     │             │
  └─────────────┘      └──────────────┘     └─────────────┘
```

> **Stack:** see [docs/techstack.md](docs/techstack.md). In short — React Router v8
> and Tailwind on the frontend, Hono on Cloudflare Workers for the API and
> automation engine, Turso for data, Cloudflare Queues for background work.
> The platform runs entirely on free tiers, which is a
> [deliberate and binding constraint](docs/adr/0002-free-tier-only-constraint.md).

---

## 🔄 Core automation philosophy

The platform is event-driven and worker-based. **The API does not perform
expensive operations synchronously.**

```
User/API Event  →  Create Job  →  Queue  →  Worker  →  Process
                                                          │
                                                          ▼
                            Notification  ←  Database  ←──┘
```

For example, when a new job is found:

```
New Job Found
     ↓
Normalize
     ↓
Deduplicate
     ↓
Extract Skills
     ↓
Classify
     ↓
Calculate Match Score
     ↓
Check User Preferences
     ↓
Check Target Company
     ↓
Generate Recommendation
     ↓
Notify User
```

---

## 🔎 Job discovery engine

The system continuously discovers jobs from multiple sources.

**ATS platforms** — Greenhouse, Lever, Ashby, SmartRecruiters, and other public
ATS systems.

**Company career pages** — the system maintains a list of career pages and checks
them periodically.

**Other sources** — public job APIs, RSS feeds, public feeds, search/index
sources, and other legally accessible public sources.

### Data collection

Each source has a dedicated collector, and all collectors feed one pipeline:

```
Greenhouse Collector
Lever Collector
Ashby Collector
SmartRecruiters Collector
Career Page Collector
API Collector
RSS Collector
       │
       ▼
  Raw Job Data
       │
       ▼
Normalization Pipeline
```

---

## 🧹 Job normalization

Different sources describe the same job differently:

```
Senior Software Engineer
Senior Software Engineer - Backend
Backend Engineer
Software Engineer - Node.js
```

The system normalizes: job title, company, location, remote status, employment
type, salary, skills, description, requirements, experience, source, application
URL, posted date, and updated date.

---

## ♻️ Deduplication

Duplicate jobs must not appear repeatedly. Duplicates are identified using
multiple signals.

Primary duplicate key:

```
company_id + normalized_job_title + normalized_location + source + external_job_id
```

Additional similarity checks: job description similarity, application URL,
company, location, salary, and job title.

### Canonical job model

A job has **one canonical internal record**, even when it exists on multiple
sources:

```
Canonical Job
     │
     ├── Greenhouse Source
     ├── Linked Source
     └── Company Career Page
```

Source information is preserved rather than discarded.

---

## 🧠 Job intelligence engine

Every discovered job passes through an analysis pipeline:

```
Job → Extract Skills → Extract Experience → Extract Location → Extract Salary
    → Identify Role → Identify Seniority → Identify Employment Type
    → Compare with User → Generate Score
```

### Personalized matching

Each user has a professional profile:

```json
{
  "role": "Full Stack Developer",
  "experience": 2,
  "skills": ["React", "Node.js", "NestJS", "TypeScript", "MongoDB", "PostgreSQL"],
  "locations": ["Hyderabad", "Pune", "Remote"],
  "minimum_salary": 600000
}
```

The matching engine compares every job against this profile.

### Job score

Each job receives a relevance score:

```
Job Score = Skill Match
          + Experience Match
          + Location Match
          + Salary Match
          + Role Match
          + Seniority Match
          + Company Preference
          + Employment Preference
```

```
92/100  🔥 Excellent Match
```

---

## 📰 News & trends intelligence

The platform continuously collects hiring-related news and trends. **The feed must
not be generic** — it is personalized to the user's professional profile.

### Pipeline

```
News Sources
     ↓
News Collector
     ↓
Classification
     ↓
Extract: Company · Industry · Role · Skills · Location · Hiring Signal
     ↓
Compare With User Profile
     ↓
Relevance Score
     ↓
Personalized Feed
```

### Personalization by role

| Developer sees | Marketing professional sees |
| --- | --- |
| Software engineering hiring | Marketing hiring |
| Backend / full-stack hiring | Growth roles |
| AI engineering hiring | Digital & performance marketing |
| Developer demand & tech trends | Brand hiring |
| Companies expanding engineering | Marketing team expansion |
| Engineering layoffs / mass hiring | Marketing layoffs / mass hiring |

Marketing news should not dominate a developer's feed, and vice versa.

---

## 📈 Mass hiring intelligence

One of the major features. The platform detects when a company appears to be
significantly increasing hiring.

```
Company Job Count → Historical Job Count → Compare Growth → Detect Hiring Spike
                 → Analyze Departments → Identify Roles → Generate Hiring Signal
```

Example signal:

```
🚨 Hiring Surge Detected

Company: XYZ

Current openings: 84
30 days ago:      31
Growth:           +171%

Primary hiring areas:
- Engineering
- AI
- Product

Your relevance: 94%
```

---

## 🏢 Target companies

Users create company campaigns:

```
Campaign: "Target Hyderabad Product Companies"

Companies:
- Company A
- Company B
- Company C
```

The platform monitors them continuously. For each target company it tracks:

```
Monitor
├── New jobs
├── Job count
├── Hiring growth
├── Departments hiring
├── Locations
├── News
├── Funding
├── Expansion
├── Layoffs
└── Relevant contacts
```

### Company intelligence profile

```
Company
├── Current Openings
├── Historical Openings
├── Hiring Growth
├── Departments
├── Locations
├── Technologies
├── Hiring Signals
├── News
├── Funding
├── Expansion
└── Relevant Contacts
```

---

## 🤝 Networking & outreach

### Contact discovery

The platform identifies potentially useful contacts related to an opportunity —
recruiters, hiring managers, engineering managers, team leads, employees in the
target department, alumni, and relevant connections — and ranks them by relevance.

### Templates

Users maintain outreach templates: recruiter outreach, referral request, hiring
manager outreach, cold email, follow-up, thank you, interview follow-up.

Templates support dynamic variables:

```
Hi {{first_name}},

I noticed that {{company}} is hiring for {{job_title}}.
My experience with {{matching_skill}} closely aligns with the role...
```

### AI personalization

Rather than sending an identical message to everyone:

```
Template + Person Info + Company Info + Job Info + User Profile
                              ↓
                             AI
                              ↓
                    Personalized Message
```

### Outreach tracking

```
Draft → Ready → Sent → Follow-up Required → Replied → Interested / Not Interested
```

---

## 📋 Application tracking

Every application has a lifecycle:

```
Saved → Applied → Application Viewed → Recruiter Contacted → Assessment
      → Interview → Technical Round → HR Round → Offer / Rejected
```

Users can also update status manually.

### Follow-up automation

The system identifies applications requiring follow-up and can generate the
message automatically:

```
Application: XYZ Company
Applied:     10 days ago
Status:      No response

→ Follow-up recommended
```

### Auto apply / assisted apply

Supported where technically and legally appropriate, in four modes: **manual**,
**assisted**, **semi-automated**, and **automated**.

```
Job → Eligibility Check → Application Form Detection → Resume Selection
    → Question Extraction → AI Answer Suggestions → User Review / Approval
    → Submission
```

The system maintains an application audit trail.

---

## 🔔 Notifications

Users receive notifications only for meaningful events:

- 🔥 Excellent job match
- 🚨 Company hiring surge
- 📰 Important hiring news
- 🎯 Target company opened a new role
- 📩 Follow-up required
- 🤝 Relevant networking opportunity
- 💼 Application status changed

Channels: in-app, email, push, and other supported channels.

---

## 🧵 Background job system

The majority of the platform operates through background workers.

| Domain | Workers |
| --- | --- |
| Jobs | `JobDiscovery`, `JobNormalization`, `JobDeduplication`, `JobAnalysis`, `JobScoring` |
| Companies | `CompanyMonitoring`, `MassHiringDetection` |
| News | `NewsDiscovery`, `NewsClassification`, `TrendDetection` |
| Outreach | `ContactDiscovery`, `OutreachGeneration`, `Followup` |
| Other | `Notification`, `ApplicationTracking` |

### Scheduled jobs

| Frequency | Task |
| --- | --- |
| Every 5 minutes | Check critical queues |
| Every 15 minutes | Check selected job sources |
| Every hour | Process new jobs |
| Every 6 hours | Analyze company hiring changes |
| Every 12 hours | Discover relevant news |
| Daily | Recalculate scores; check follow-ups |
| Weekly | Generate job-search intelligence report |

Schedules are configurable.

> **Note:** these frequencies describe the target design. Actual cadence is
> constrained by free-tier limits — see
> [ADR-0002](docs/adr/0002-free-tier-only-constraint.md), which explains how
> sources are polled in rotation by a single dispatcher.

---

## 🔄 Complete automation flow

```
                       INTERNET
                          │
        ┌─────────────────┼─────────────────┐
        ▼                 ▼                 ▼
     Job Sites        Companies           News
        │                 │                 │
        └─────────────────┼─────────────────┘
                          ▼
                   DATA COLLECTORS
                          ▼
                      RAW DATA
                          ▼
                   NORMALIZATION
                          ▼
                   DEDUPLICATION
                          ▼
                    AI ANALYSIS
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
        Jobs          Companies          News
          │               │               │
          ▼               ▼               ▼
       Scoring        Hiring          Relevance
          │            Signals           Score
          └───────────────┼───────────────┘
                          ▼
                 USER PERSONALIZATION
                          ▼
                 RECOMMENDATION ENGINE
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
        Jobs            News           Actions
          │               │               │
          ▼               ▼               ▼
      Dashboard      News Feed        Outreach
                                          ▼
                                    Notifications
```

---

## 🗄️ Data model

### Core entities

| Group | Entities |
| --- | --- |
| User | `User`, `UserProfile`, `Skill`, `UserSkill`, `Preference` |
| Company | `Company`, `CompanySource`, `CompanyMetric`, `CompanyHiringSignal` |
| Job | `Job`, `JobSource`, `JobSnapshot`, `JobSkill`, `JobScore` |
| News | `News`, `NewsSource`, `NewsTopic`, `NewsScore` |
| Campaign | `Campaign`, `CampaignCompany` |
| Contact | `Contact`, `ContactCompany`, `ContactJob` |
| Outreach | `Outreach`, `OutreachTemplate`, `OutreachMessage` |
| Application | `Application`, `ApplicationEvent`, `ApplicationNote` |
| System | `Notification`, `AutomationJob`, `AutomationExecution` |

### Relationships

```
User                    Company                 Job
├── Profile             ├── Jobs                ├── Company
├── Preferences         ├── News                ├── Skills
├── Skills              ├── Hiring Signals      ├── Sources
├── Applications        ├── Contacts            ├── Scores
├── Campaigns           └── Campaigns           └── Applications
├── Contacts
└── Notifications
```

---

## 🛡️ Reliability

Background automation is designed for failure. Every worker supports retry,
exponential backoff, timeout, idempotency, dead-letter queue, logging,
monitoring, and error tracking.

```
Worker → Failure → Retry #1 → Failure → Retry #2 → Failure → Retry #3
                                                                │
                                                                ▼
                                    Alert / Manual Review ← Dead Letter Queue
```

---

## 🔐 Security

The platform implements authentication, authorization, secure sessions, encrypted
sensitive data, API rate limiting, input validation, secure secrets management,
audit logs, and role-based access where required.

**Credentials for external services are never stored as plain text.**

---

## 🧪 Observability

Every automation job is observable. Tracked per job: job id, worker, started at,
completed at, duration, status, retry count, error, input, output.

Monitored: API errors, queue failures, worker failures, scraper failures, AI
failures, database performance, external API failures, notification failures.

---

## 📊 User experience

### Dashboard

```
-----------------------------------------
         JOB INTELLIGENCE
-----------------------------------------
🔥 Recommended Jobs       12
🎯 Excellent Matches       5
🚨 Hiring Surges           3
📰 Relevant Trends         8
📩 Follow-ups              4
🏢 Target Companies       17
-----------------------------------------
Applications
-----------------------------------------
Applied                   42
Interviews                 7
Offers                     1
Rejected                  18
In Progress               16
-----------------------------------------
```

### Recommendation feed

```
🔥 96% Match

Senior Full Stack Engineer
XYZ Technologies

Hyderabad · ₹8L - ₹12L

Why this matches:
✓ React          ✓ Node.js
✓ TypeScript     ✓ 2+ years experience
✓ Hyderabad      ✓ Salary above preference

[View Job]  [Save]  [Apply]
```

### Intelligence feed

```
🚨 Hiring Intelligence

ABC Technologies increased engineering
openings by 140% over the last 30 days.

Your relevance: 91%

[View Company]
```

### Weekly intelligence report

```
YOUR WEEKLY JOB INTELLIGENCE

New relevant jobs:       147
Excellent matches:        21
Target companies hiring:   8
Mass hiring signals:       4
Applications sent:        12
Interviews:                3
Follow-ups due:            5

Top hiring companies:  1. Company A  2. Company B  3. Company C
Top emerging skills:   1. AI         2. TypeScript 3. Cloud
```

---

## 🤖 AI agent architecture

The system can eventually be divided into specialized agents:

```
                    ORCHESTRATOR
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
 Job Intelligence  Company Intelligence  News Intelligence
     Agent               Agent               Agent
        └────────────────┼────────────────┘
                         ▼
                  Outreach Agent
                         ▼
                 Application Agent
                         ▼
                 Notification Agent
```

**Agents do not directly perform arbitrary actions.** They operate through
controlled tools and workflows.

---

## 🔄 Event-driven architecture

| Domain | Events |
| --- | --- |
| Jobs | `JOB_DISCOVERED`, `JOB_UPDATED`, `JOB_DUPLICATE_DETECTED`, `JOB_SCORED`, `HIGH_MATCH_JOB_FOUND` |
| Companies | `COMPANY_HIRING_SURGE_DETECTED` |
| News | `NEWS_DISCOVERED`, `RELEVANT_NEWS_FOUND` |
| Applications | `APPLICATION_CREATED`, `APPLICATION_STATUS_CHANGED`, `FOLLOWUP_DUE` |
| Outreach | `CONTACT_FOUND`, `OUTREACH_GENERATED`, `OUTREACH_SENT` |

Events trigger downstream workers.

---

## 🧠 Personalization engine

The platform continuously refines its understanding of the user's career profile
from: resume, skills, experience, previous applications, saved jobs, rejected
jobs, applied jobs, target companies, preferred locations, salary expectations,
preferred roles, and career goals.

### Learning from behavior

```
User repeatedly saves Backend Jobs    →  Backend roles ranked higher
User repeatedly ignores Marketing Jobs →  Marketing relevance decreases
```

This **supplements** explicit user preferences — it does not blindly override them.

---

## 🚀 Roadmap

### Phase 1 — MVP: the core intelligence loop

| Area | Scope |
| --- | --- |
| User | Authentication, profile, resume, skills, preferences, target roles, locations, salary |
| Jobs | Collectors, normalization, deduplication, job database, search, scoring, recommendations |
| Companies | Company database, target companies, monitoring, hiring count |
| Automation | Scheduled collectors, background workers, queue system, notifications |

### Phase 2 — Intelligence

News intelligence, hiring trends, mass-hiring detection, personalized news feed,
company intelligence, advanced scoring, weekly reports.

### Phase 3 — Networking

Contact discovery, network intelligence, outreach templates, AI personalization,
follow-up automation, outreach tracking.

### Phase 4 — Applications

Application tracking, application automation, assisted apply, resume optimization,
AI application assistance, advanced career analytics.

---

## 💡 Product philosophy

This is not another job board.

| Traditional job board | This platform |
| --- | --- |
| User → Searches → Finds Job → Applies | Continuous monitoring → Data collection → AI analysis → Personalization → Scoring → Opportunity detection → Recommended action → Automation → User |

It functions as a **personal career intelligence & automation system**.

### Core differentiator

The strongest differentiator is not *"find jobs."* It is:

> **"Understand the job market continuously and tell me where I should focus my
> career-search effort."**

The system transforms raw internet data into:

```
DATA → INFORMATION → INTELLIGENCE → RECOMMENDATION → ACTION → RESULT
```

### Long-term vision

The user should be able to say:

> *"I'm looking for a Full Stack Developer role in Hyderabad with at least ₹7 LPA."*

The system then continuously finds jobs, analyzes them, removes duplicates, scores
them, monitors companies, detects hiring surges, reads relevant hiring news, finds
useful contacts, prepares outreach, tracks applications, reminds about follow-ups,
and generates intelligence reports — **while keeping the user in control of
important actions.**

---

## 📌 Final architecture principle

Keep the system modular.

```
              ┌─────────────────────┐
              │       FRONTEND      │
              └──────────┬──────────┘
              ┌──────────▼──────────┐
              │         API         │
              └──────────┬──────────┘
           ┌─────────────▼─────────────┐
           │      DOMAIN SERVICES      │
           └─────────────┬─────────────┘
           ┌─────────────▼─────────────┐
           │      EVENT / QUEUE        │
           └─────────────┬─────────────┘
                         │
    ┌────────────────────┼────────────────────┐
    ▼                    ▼                    ▼
Job Workers        Company Workers       News Workers
    └────────────────────┼────────────────────┘
                         ▼
                    AI SERVICES
                         ▼
                     DATABASE
                         ▼
                  NOTIFICATIONS
```

Every major component should evolve independently without rewriting the entire
application.

---

## 🏁 End goal

Build a system where the user does not have to spend hours every day searching for
opportunities. Instead:

> The system continuously searches the market, understands what is happening,
> identifies opportunities relevant to the individual, ranks them, and prepares
> the next action automatically.
