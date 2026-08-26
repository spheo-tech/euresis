# ADR-0004: Use React Router v8 with Tailwind and react-query-kit for the frontend

- **Status:** Accepted
- **Date:** 2026-08-26
- **Deciders:** Project owner
- **Supersedes:** none
- **Superseded by:** none

## Context

The README suggested Next.js. That was written before
[ADR-0002](0002-free-tier-only-constraint.md) (zero cost) and
[ADR-0003](0003-backend-framework-hono-on-cloudflare-workers.md) (Hono on
Cloudflare Workers), both of which change what the frontend should be.

Two things in particular:

- The backend already exists as a separate Hono Worker serving a JSON API. The
  frontend does not need its own server-side data layer, and a framework that
  assumes one adds weight without adding value.
- Vercel's Hobby plan was rejected for the backend because it refuses cron
  schedules more frequent than daily. Keeping the frontend on Vercel anyway would
  mean two vendors and two sets of quotas, against ADR-0002 rule 7.

The frontend itself is a fairly conventional authenticated dashboard: job feed,
company views, news feed, applications, outreach. It is read-heavy, personalised,
and behind a login — so SEO and public static rendering are close to irrelevant,
and the README's PWA goal matters more.

## Decision

We will build the frontend with **React Router v8** in framework mode, styled with
**Tailwind CSS**, with server state managed by **`react-query-kit`** over TanStack
Query.

| Concern | Choice |
| --- | --- |
| Framework | React Router v8, framework mode |
| Build tool | Vite 7 |
| Styling | Tailwind CSS, tokens in `app.css` `@theme` |
| Server state | TanStack Query via `react-query-kit` |
| Client state | Local state and URL params; Zustand only when genuinely global |
| Forms | React Hook Form + Zod |
| Animation | Framer Motion |
| Hosting | Cloudflare Pages/Workers, alongside the API |

v8 is the current major (8.0 shipped June 2026, 8.2 in July). It is **ESM-only**
and raises baselines to **Node 22.22+, React 19.2.7+, and Vite 7+**. The project
adopts v8 rather than v7 because v8 is stable, its breaking changes are minimal,
and starting a greenfield project on the previous major only schedules a migration.

React Router now follows a yearly major cadence timed to Node LTS end-of-life,
which means a major upgrade is a routine annual task rather than a rare event.

### Binding conventions

The frontend's conventions are non-negotiable and live in the
[web rulebook](../rulebook/frontend.md). The ones with architectural weight:

- **No explanatory comments.** Only `TODO`/`FIXME`/`HACK` markers and tooling
  directives.
- **No file exceeds 150 lines.**
- **All API access goes through `createQuery` / `createMutation` factories.**
  Raw `useQuery` in a component fails review.
- **Reuse is enforced.** Second occurrence of anything gets extracted; the
  extraction deletes every copy it replaced.
- **Design tokens only** — `text-primary`, `text-secondary`, `bg-background`.
  No hardcoded hex values or ad-hoc grays.

## Alternatives considered

### Next.js (the README's suggestion)

The default choice for React, with excellent DX and a mature ecosystem. Rejected
because its principal advantages — RSC, SSR, ISR, image optimisation, file-based
API routes — are aimed at problems this product does not have. It is an
authenticated dashboard with a separate API backend, so server rendering buys
little, and adopting it would mean a second hosting vendor after ADR-0003 already
rejected Vercel for the backend. Next.js on Cloudflare is possible but has rough
edges that a plain Vite SPA does not.

### Remix

Effectively resolved: Remix v2 reached end of life in June 2026 and its lineage
continues as React Router v7/v8. Choosing "Remix" today means choosing React
Router.

### TanStack Start

Genuinely attractive — excellent type safety and a natural fit with TanStack
Query, which we already use. Rejected as the younger option with a smaller
ecosystem; React Router is the more conservative choice for a project that will be
maintained by one person over a long period.

### Plain Vite + React with a routing library

The lightest option, and adequate. React Router framework mode was preferred for
its loaders, nested routing, and typed route modules, which give structure a bare
SPA would leave to convention.

### Raw TanStack Query without `react-query-kit`

`react-query-kit` is a thin wrapper, and the argument against it is one more
dependency. It was chosen because it turns each endpoint into a single typed
factory with a colocated key, which removes the two most common bugs in TanStack
Query codebases: mistyped query keys and inconsistent cache invalidation.

## Consequences

### Positive

- **One vendor.** Frontend and API both sit on Cloudflare's free tier, one set of
  quotas, per ADR-0002 rule 7.
- **Lighter than Next.js** for a product that does not need server rendering.
- **Client-side routing suits a PWA**, which the README calls for.
- **Zod schemas are shared** with the backend, so a validation rule is written
  once and enforced on both sides.
- **`react-query-kit` centralises cache keys**, making invalidation predictable.
- **Stable, conventional stack** that one developer can maintain.

### Negative

- **No SSR by default**, so first paint is slower than a server-rendered page and
  public/marketing pages would need separate handling.
- **SEO is weak** — acceptable for an authenticated dashboard, a real cost if
  public pages are ever wanted.
- **ESM-only and Node 22+** may exclude older tooling or libraries.
- **Yearly majors** mean a recurring upgrade obligation.
- **`react-query-kit` is a small dependency** with a smaller community than
  TanStack Query itself, and is a bet on the maintainer.
- **The 150-line cap creates many small files**, which is a real navigation cost
  accepted deliberately in exchange for readability.

### Risks and mitigations

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Public/marketing pages later need SEO | Medium | Serve them as separate prerendered routes or static pages; the dashboard's needs do not change |
| `react-query-kit` becomes unmaintained | Low–Medium | It is a thin wrapper over TanStack Query; unwinding it is mechanical |
| Annual major upgrades are skipped and accumulate | Medium | Treat the June release as scheduled maintenance rather than optional |
| Zod schemas drift between frontend and backend | Medium | Schemas live in one shared location and are imported by both, never copied |
| The 150-line cap encourages premature splitting | Medium | Split along real responsibility boundaries; a slightly-over file is better than two incoherent ones |

## Revisit if

- Public, SEO-relevant pages become a product requirement.
- The dashboard's first-paint performance becomes a real complaint that
  client-side rendering cannot address.
- TanStack Start matures enough that its type-safety advantages outweigh React
  Router's larger ecosystem.
