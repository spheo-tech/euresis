# CLAUDE.md

Guidance for Claude Code and any other agent working in this repository.

## Read the rulebooks first

The conventions in `docs/rulebook/` are **binding**, not suggestions. Read the one
that covers the area you are touching before writing code:

| Rulebook | Covers |
| --- | --- |
| [docs/rulebook/frontend.md](docs/rulebook/frontend.md) | `web/` — React Router v8, TypeScript, Tailwind |
| [docs/rulebook/backend.md](docs/rulebook/backend.md) | `server/` — Hono, Cloudflare Workers, Turso |
| [docs/rulebook/git.md](docs/rulebook/git.md) | Branches, commits, pull requests |

Decisions and their rationale live in [docs/adr/](docs/adr/); the stack itself is
summarised in [docs/techstack.md](docs/techstack.md). When a rule exists because
of a decision, the rulebook links the ADR — read it before proposing a change
that contradicts it.

## The rules that apply everywhere

Non-negotiable across the whole repository:

1. **No explanatory comments.** Only `TODO`/`FIXME`/`HACK` markers and tooling
   directives such as `// @ts-expect-error`. No JSDoc blocks. Meaning is carried
   by names, types, and structure — if a reader needs prose, rename the thing or
   split it. Rationale goes in an ADR or the commit message, never beside the code.
2. **No duplication.** Second occurrence gets extracted, extensions beat clones,
   and an extraction deletes every copy it replaced.
3. **No file exceeds 150 lines.**

## Naming

**Every file in `web/` uses `kebab-case`.** Components, hooks, utilities, types,
data, and route modules alike — `profile-fields.tsx`, `use-profile-draft.ts`,
`multi-select-field.tsx`. The exports keep their normal casing (`ProfileFields`,
`useProfileDraft`); only the filename is kebab-case.

React Router route modules are the one place where the framework's own dot
segments survive, and they stay kebab-case around them: `jobs.$id.apply.tsx`,
`register.review.tsx`.

Directories are kebab-case too.

## Frontend essentials

Full detail in the [web rulebook](docs/rulebook/frontend.md). The rules most
often broken:

- **Mobile first.** Unprefixed Tailwind classes are the phone layout; `sm:`/`md:`
  only ever add to it. Never patch a desktop layout with `max-*` variants. Tap
  targets ≥ 44 px. Test at 320 px.
- **Design tokens only.** `text-primary` (brand green), `text-secondary` (gray
  body), `bg-background` (dark). Never hardcode hex or `text-gray-*`. Semantic
  states (`success`, `warning`, `danger`) are distinct from `primary`.
- **API access** goes through `createQuery` / `createMutation` from
  `react-query-kit`. Raw `useQuery` in a component fails review.
- **Forms** are React Hook Form + Zod. No per-field `useState`.
- **Toast on every mutation** success and error.
- **Non-component files** live in app-level folders — hooks in `app/hooks/`,
  constants in `app/data/`, types in `app/types/`, Zod schemas in
  `app/schemas/` — and are imported with the `~/*` alias, never a relative path.
- **Types never share a file with API calls.** An `api/` module holds query and
  mutation factories only; its request and response shapes are declared in
  `app/types/` (grouped by domain) and composed with `Pick`/`Omit`/`Partial`/
  `z.infer` rather than hand-written twice. A `*Props` interface is the one type
  that stays with its component, because it has exactly one consumer.
- **Schemas are not types.** A Zod schema is runtime code and belongs in
  `app/schemas/`; infer its type with `z.infer` instead of restating the shape.
- **Shared primitives** live in `components/ui/`; feature components in
  `components/<feature>/`.

## Backend essentials

Full detail in the [server rulebook](docs/rulebook/backend.md).

- **Layers are one-directional:** `routes → domain → repositories`. Routes hold no
  business logic and no SQL, never import from `workers/`, and collectors never
  import from `repositories/`. Logic both a route and a worker need lives in
  `services/`.
- **`domain/` is framework-free** — it imports neither Hono nor Cloudflare nor
  libSQL types, and it imports types rather than schemas. Validation happens at
  the boundary; domain receives already-parsed shapes.
- **Rows never leave the repository.** A `*Row` type lives in a `*-rows.ts`
  module beside its queries and is never exported past them. Repositories map
  rows to domain types (`is_remote` → `isRemote`, JSON `TEXT` → a real array) and
  return those. A route that reads `row.company_name` is in the wrong layer.
- **Types in `src/types/`, schemas in `src/schemas/`**, both grouped by domain.
  Compose with `Pick`/`Omit`/`Partial`/`z.infer`; never hand-write a shape twice.
- **Imports use the `@/` alias**, never a climbing relative path.
- **Platform limits are rules:** 10 ms CPU per invocation, 50 subrequests, 5 cron
  triggers per account, 10k queue ops/day, 24 h queue retention. Work is
  batched, checkpointed, resumable, and idempotent.
- **TypeScript strict, no `any`.** `unknown` plus a Zod parse at every boundary.

## Commands

```bash
make dev        # API on :8787 and web on :5173
make migrate    # apply migrations to the configured database
make check      # typecheck both projects, then run server tests
make build      # production build of the web app
```

Run `make check` before considering a change done.

## Database

Turso (libSQL) — the dialect is **SQLite, not PostgreSQL**. No `jsonb`, no
arrays, no native enums, no `pgvector`; FTS5 instead of `tsvector`, and a
single-writer model. See
[ADR-0001](docs/adr/0001-use-turso-as-primary-database.md).

Migrations are append-only files in `server/migrations/`, applied in filename
order and recorded in a `_migrations` table. **Never edit a migration that has
already been applied** — add a new one.

## Git

Branch as `<type>/<short-kebab-summary>`, commit as
`<type>(<scope>): <subject>` in imperative mood. The body explains **why**, not
what — with no comments in the code, the history is where reasoning lives. One
logical change per commit; never mix a refactor with a behaviour change. Full
rules in the [git rulebook](docs/rulebook/git.md).

## Cost constraint

Everything runs inside a free tier
([ADR-0002](docs/adr/0002-free-tier-only-constraint.md)). Before adding a
dependency or a service, confirm it stays at zero recurring cost.
