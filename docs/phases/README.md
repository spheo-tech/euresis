# Delivery Phases

Implementation plans, one document per phase. The [README](../../README.md)
roadmap says *what* each phase contains; these documents say *how it gets built*,
in the order it gets built.

| Phase | Scope | Status |
| --- | --- | --- |
| [Phase 1](phase-1.md) | Onboard, fetch jobs, match, auto apply | In progress |
| Phase 2 | Companies, news intelligence, hiring trends, mass-hiring detection | Not started |
| Phase 3 | Contact discovery, outreach, follow-up automation | Not started |
| Phase 4 | Full application tracking and analytics | Not started |

Phase 1 is deliberately one complete path rather than a broad foundation:
a user onboards, jobs are fetched, matched, and applied to. Anything not on that
path — companies as a feature, news, outreach — is later, even where the
[README](../../README.md) roadmap lists it earlier.

## How these documents are used

A phase document is broken into **work items**, each small enough to be one
branch and one pull request. An item states what is being built, what "done"
means, and which constraints from the [ADRs](../adr/) apply to it.

They are working documents: as items are completed the status is updated in the
same pull request that completes them, so the phase document always reflects
reality rather than intent.

Conventions in the [rulebooks](../rulebook/) are binding on every item here.
